import { Resend } from "resend";

const brevoApiKey = () => process.env.BREVO_API_KEY?.trim() ?? "";
const resendApiKey = () => process.env.RESEND_API_KEY?.trim() ?? "";
const fromAddress = () => process.env.MAIL_FROM?.trim() ?? "";
const brevoFromAddress = () =>
  process.env.BREVO_SENDER?.trim() || fromAddress();
const replyToAddress = () => process.env.MAIL_REPLY_TO?.trim() ?? "";

export const getAppUrl = (): string =>
  (process.env.APP_URL?.trim() || "https://kinfeast.vercel.app").replace(
    /\/$/,
    "",
  );

/**
 * Brevo is the default sender because it works without an owned domain; Resend
 * stays as the fallback for whenever a verified sending domain exists.
 */
export const isMailConfigured = (): boolean =>
  (brevoApiKey().length > 0 && brevoFromAddress().length > 0) ||
  (resendApiKey().length > 0 && fromAddress().length > 0);

export const activeMailProvider = (): "brevo" | "resend" | null => {
  if (brevoApiKey().length > 0 && brevoFromAddress().length > 0) return "brevo";
  if (resendApiKey().length > 0 && fromAddress().length > 0) return "resend";

  return null;
};

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Where a reply should land when it is not the sending address. */
  replyTo?: string;
}

interface MailSender {
  name: string;
  email: string;
}

/**
 * MAIL_FROM is either "KinFeast <hello@example.com>" or a bare address; Brevo
 * wants the two pieces apart, Resend takes the whole string.
 */
const parseFrom = (raw: string): MailSender => {
  const match = raw.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);

  if (!match) {
    return { name: "KinFeast", email: raw.trim() };
  }

  const name = match[1].replace(/^"|"$/g, "").trim();

  return { name: name || "KinFeast", email: match[2].trim() };
};

const sendWithBrevo = async (message: MailMessage): Promise<void> => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": brevoApiKey(),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: parseFrom(brevoFromAddress()),
      to: [{ email: message.to }],
      subject: message.subject,
      htmlContent: message.html,
      textContent: message.text,
      ...(message.replyTo?.trim() || replyToAddress().length > 0
        ? { replyTo: { email: message.replyTo?.trim() || replyToAddress() } }
        : {}),
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");

    // The provider's reason is logged, never returned to the caller.
    console.error(
      "[mail] Brevo rejected the message:",
      response.status,
      detail.slice(0, 300),
    );

    throw new Error("EMAIL_SEND_FAILED");
  }
};

const sendWithResend = async (message: MailMessage): Promise<void> => {
  const client = new Resend(resendApiKey());
  const result = await client.emails.send({
    from: fromAddress(),
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
    ...(message.replyTo?.trim() ? { replyTo: message.replyTo.trim() } : {}),
  });

  if (result.error) {
    console.error("[mail] Resend rejected the message:", result.error.message);

    throw new Error("EMAIL_SEND_FAILED");
  }
};

/**
 * Sends one message through the configured provider. Throws when mail is not
 * configured or the provider rejects the message, so callers fail closed
 * instead of telling someone an email is on its way when it is not.
 */
export const sendMail = async (message: MailMessage): Promise<void> => {
  const provider = activeMailProvider();

  if (!provider) {
    throw new Error("EMAIL_NOT_CONFIGURED");
  }

  if (provider === "brevo") {
    await sendWithBrevo(message);

    return;
  }

  await sendWithResend(message);
};
