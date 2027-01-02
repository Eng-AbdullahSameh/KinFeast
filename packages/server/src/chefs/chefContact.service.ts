import pool from "../config/database.js";
import { sendMail } from "../mail/mail.service.js";

export interface ChefContactInput {
  name: string;
  email: string;
  message: string;
}

export interface ChefContactTarget {
  id: string | number;
  name: string;
  username: string;
  email: string;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Header values travel through the mail provider as JSON, but a newline in a
 * name or an address is still how a header gets injected, so both are flattened
 * before they are used.
 */
const oneLine = (value: string): string => value.replace(/[\r\n]+/g, " ").trim();

/**
 * The chef the message is for. `contact_email` is read here and nowhere else:
 * it is the delivery address, never a value the API returns. A chef without a
 * stored address has no contact block, so the endpoint treats that the same as
 * an unknown chef and reveals nothing either way.
 */
export const getChefContactTarget = async (
  username: string,
): Promise<ChefContactTarget | null> => {
  const result = await pool.query(
    `
      SELECT
        u.id,
        u.name,
        u.username,
        NULLIF(BTRIM(u.contact_email), '') AS email
      FROM users u
      WHERE LOWER(u.username) = LOWER($1)
        AND u.role = 'chef'
      LIMIT 1
    `,
    [username],
  );

  const row = result.rows[0];

  if (!row?.email) return null;

  return {
    id: row.id,
    name: String(row.name || "").trim(),
    username: String(row.username || "").trim(),
    email: String(row.email).trim(),
  };
};

interface ChefContactEmailInput extends ChefContactInput {
  chefName: string;
}

/**
 * One message to the chef, Arabic (fusha) first and English under it, like the
 * rest of the site's email. The visitor's address rides in the reply-to header,
 * so the chef answers from their own mailbox and neither address is ever
 * printed on the site.
 */
const buildChefContactEmail = (
  input: ChefContactEmailInput,
): { subject: string; html: string; text: string } => {
  const visitorName = oneLine(input.name);
  const visitorEmail = oneLine(input.email);
  const chefName = oneLine(input.chefName);
  const message = input.message.trim();

  const paragraphs = (lines: string[], rtl: boolean): string =>
    lines
      .map(
        (line) =>
          `<p dir="${rtl ? "rtl" : "ltr"}" style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#44403c;text-align:${rtl ? "right" : "left"};">${escapeHtml(line)}</p>`,
      )
      .join("");

  const quoted = (rtl: boolean): string =>
    `<blockquote dir="auto" style="margin:18px 0;padding:14px 16px;border-${rtl ? "right" : "left"}:3px solid #f97316;background:#fafaf9;border-radius:12px;font-size:15px;line-height:1.8;color:#1c1917;white-space:pre-line;">${escapeHtml(message)}</blockquote>`;

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
  <body style="margin:0;background:#fafaf9;padding:24px 12px;font-family:'Segoe UI',Tahoma,Arial,sans-serif;">
    <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:18px;">
      <tr>
        <td style="padding:26px 26px 6px;">
          <p style="margin:0;font-size:13px;font-weight:700;letter-spacing:0.14em;color:#f97316;text-transform:uppercase;">KinFeast</p>
        </td>
      </tr>
      <tr>
        <td style="padding:6px 26px 26px;">
          <h1 dir="rtl" style="margin:10px 0 16px;font-size:21px;line-height:1.4;color:#1c1917;text-align:right;">رسالة جديدة من ${escapeHtml(visitorName)}</h1>
          ${paragraphs(
            [
              `مرحبًا ${chefName}،`,
              "وصلت رسالة جديدة إلى صفحتك على KinFeast.",
              "إذا رددت على هذه الرسالة مباشرة فسيصل ردّك إلى المرسل.",
            ],
            true,
          )}
          ${quoted(true)}
          <hr style="margin:26px 0 20px;border:none;border-top:1px solid #e7e5e4;" />
          <h2 dir="ltr" style="margin:0 0 14px;font-size:17px;line-height:1.4;color:#1c1917;text-align:left;">A new message from ${escapeHtml(visitorName)}</h2>
          ${paragraphs(
            [
              `Hello ${chefName},`,
              "Someone sent you a message through your KinFeast chef page.",
              "Replying to this email goes straight back to them.",
            ],
            false,
          )}
          ${quoted(false)}
          <p dir="rtl" style="margin:26px 0 0;font-size:12px;line-height:1.6;color:#a8a29e;text-align:right;">أُرسلت هذه الرسالة من نموذج التواصل في صفحتك على KinFeast. عنوان المرسل محفوظ في خانة الردّ فقط، ولا يظهر في الموقع.</p>
          <p dir="ltr" style="margin:4px 0 0;font-size:12px;line-height:1.6;color:#a8a29e;text-align:left;">Sent from the contact form on your KinFeast chef page. The sender's address lives in the reply-to field only and is never shown on the site.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `رسالة جديدة من ${visitorName}`,
    "",
    `مرحبًا ${chefName}،`,
    "وصلت رسالة جديدة إلى صفحتك على KinFeast.",
    "إذا رددت على هذه الرسالة مباشرة فسيصل ردّك إلى المرسل.",
    "",
    message,
    "",
    "---",
    "",
    `A new message from ${visitorName}`,
    "",
    `Hello ${chefName},`,
    "Someone sent you a message through your KinFeast chef page.",
    "Replying to this email goes straight back to them.",
    "",
    message,
  ].join("\n");

  return {
    subject: `رسالة جديدة من ${visitorName} عبر KinFeast`,
    html,
    text,
  };
};

/**
 * Sends the visitor's message to the chef. The recipient always comes from the
 * database row found by username, so this can never be pointed at another
 * address, and a provider failure is raised so the visitor is told the message
 * did not arrive.
 */
export const sendChefContactMessage = async (
  chef: ChefContactTarget,
  input: ChefContactInput,
): Promise<void> => {
  const email = buildChefContactEmail({ ...input, chefName: chef.name });

  await sendMail({
    to: chef.email,
    subject: email.subject,
    html: email.html,
    text: email.text,
    replyTo: oneLine(input.email),
  });
};
