import pool from "../config/database.js";
import { getAppUrl, isMailConfigured, sendMail } from "../mail/mail.service.js";
import type { MailMessage } from "../mail/mail.service.js";
import type { NotificationType } from "./notification.service.js";

/**
 * Emails that mirror an in-app notification. Arabic (fusha) comes first and
 * the English follows in the same message, because a notification does not
 * know which language the person reads.
 */

interface Recipient {
  name: string;
  email: string;
}

const getRecipient = async (
  userId: string | number,
): Promise<Recipient | null> => {
  const result = await pool.query(
    "SELECT name, email FROM users WHERE id = $1 AND email IS NOT NULL LIMIT 1",
    [userId],
  );

  const row = result.rows[0];

  if (!row?.email) return null;

  return {
    name: String(row.name || "").trim() || "there",
    email: String(row.email).trim(),
  };
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

interface LayoutInput {
  preheader: string;
  headingAr: string;
  bodyAr: string[];
  ctaAr?: string;
  headingEn: string;
  bodyEn: string[];
  ctaEn?: string;
  url?: string;
}

const layout = (input: LayoutInput): { html: string; text: string } => {
  const paragraphs = (lines: string[], rtl: boolean): string =>
    lines
      .map(
        (line) =>
          `<p dir="${rtl ? "rtl" : "ltr"}" style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#44403c;text-align:${rtl ? "right" : "left"};">${escapeHtml(line)}</p>`,
      )
      .join("");

  const button = (label: string | undefined, rtl: boolean): string =>
    label && input.url
      ? `<p dir="${rtl ? "rtl" : "ltr"}" style="margin:22px 0 0;text-align:${rtl ? "right" : "left"};"><a href="${escapeHtml(input.url)}" style="display:inline-block;border-radius:999px;background:#f97316;color:#ffffff;padding:12px 22px;font-size:14px;font-weight:700;text-decoration:none;">${escapeHtml(label)}</a></p>`
      : "";

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
  <body style="margin:0;background:#fafaf9;padding:24px 12px;font-family:'Segoe UI',Tahoma,Arial,sans-serif;">
    <span style="display:none;opacity:0;height:0;width:0;overflow:hidden;">${escapeHtml(input.preheader)}</span>
    <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:18px;">
      <tr>
        <td style="padding:26px 26px 6px;">
          <p style="margin:0;font-size:13px;font-weight:700;letter-spacing:0.14em;color:#f97316;text-transform:uppercase;">KinFeast</p>
        </td>
      </tr>
      <tr>
        <td style="padding:6px 26px 26px;">
          <h1 dir="rtl" style="margin:10px 0 16px;font-size:21px;line-height:1.4;color:#1c1917;text-align:right;">${escapeHtml(input.headingAr)}</h1>
          ${paragraphs(input.bodyAr, true)}
          ${button(input.ctaAr, true)}
          <hr style="margin:26px 0 20px;border:none;border-top:1px solid #e7e5e4;" />
          <h2 dir="ltr" style="margin:0 0 14px;font-size:17px;line-height:1.4;color:#1c1917;text-align:left;">${escapeHtml(input.headingEn)}</h2>
          ${paragraphs(input.bodyEn, false)}
          ${button(input.ctaEn, false)}
          <p dir="rtl" style="margin:26px 0 0;font-size:12px;line-height:1.6;color:#a8a29e;text-align:right;">أُرسلت هذه الرسالة من KinFeast لأنك تستخدم الموقع.</p>
          <p dir="ltr" style="margin:4px 0 0;font-size:12px;line-height:1.6;color:#a8a29e;text-align:left;">Sent by KinFeast because you have an account there.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    input.headingAr,
    "",
    ...input.bodyAr,
    input.url && input.ctaAr ? `\n${input.ctaAr}: ${input.url}` : "",
    "",
    "---",
    "",
    input.headingEn,
    "",
    ...input.bodyEn,
    input.url && input.ctaEn ? `\n${input.ctaEn}: ${input.url}` : "",
    "",
    "Sent by KinFeast because you have an account there.",
  ]
    .filter((line) => line !== undefined)
    .join("\n");

  return { html, text };
};

const recipeUrl = (metadata: Record<string, unknown>): string | undefined => {
  const slug = typeof metadata.recipeSlug === "string" ? metadata.recipeSlug : "";
  const id = metadata.recipeId;

  if (slug) return `${getAppUrl()}/recipes/${slug}`;
  if (id) return `${getAppUrl()}/recipes/${id}`;

  return undefined;
};

const applicationWording = (
  status: string,
): { ar: string; en: string } => {
  switch (status) {
    case "shortlisted":
      return {
        ar: "تم ترشيحك لوظيفة",
        en: "You were shortlisted",
      };
    case "hired":
      return {
        ar: "تم اختيارك لوظيفة",
        en: "You were hired",
      };
    case "rejected":
      return {
        ar: "تحديث بشأن طلب توظيف",
        en: "An update on your application",
      };
    default:
      return {
        ar: "تم الاطلاع على طلب توظيفك",
        en: "Your application was viewed",
      };
  }
};

const applicationBody = (
  status: string,
  jobTitle: string,
): { ar: string[]; en: string[] } => {
  const jobAr = `«${jobTitle}»`;
  const jobEn = `"${jobTitle}"`;

  switch (status) {
    case "shortlisted":
      return {
        ar: [
          `مرحبًا،`,
          `يسرّنا إخبارك بأنه تم ترشيحك للوظيفة ${jobAr} على KinFeast. سيتواصل معك صاحب العمل قريبًا للخطوات التالية.`,
          `يمكنك متابعة حالة الطلب من صفحة طلباتي.`,
        ],
        en: [
          "Hello,",
          `Good news: you were shortlisted for ${jobEn} on KinFeast. The employer will contact you about the next steps.`,
          "You can follow the status from your applications page.",
        ],
      };
    case "hired":
      return {
        ar: [
          `مرحبًا،`,
          `نهانيك، تم اختيارك للوظيفة ${jobAr} على KinFeast. سيتواصل معك صاحب العمل لترتيب التفاصيل.`,
          `نتمنى لك التوفيق.`,
        ],
        en: [
          "Hello,",
          `Congratulations: you were hired for ${jobEn} on KinFeast. The employer will contact you to arrange the details.`,
          "We wish you the best.",
        ],
      };
    case "rejected":
      return {
        ar: [
          `مرحبًا،`,
          `راجع صاحب العمل طلبك للوظيفة ${jobAr} ولم يقع الاختيار عليك هذه المرة.`,
          `لا يعني هذا نهاية الطريق: هناك وظائف أخرى على KinFeast، ونتمنى لك التوفيق في المرة القادمة.`,
        ],
        en: [
          "Hello,",
          `The employer reviewed your application for ${jobEn} and chose another candidate this time.`,
          "This is not the end of the road: there are other jobs on KinFeast, and we wish you the best next time.",
        ],
      };
    default:
      return {
        ar: [
          `مرحبًا،`,
          `اطّلع صاحب العمل على طلبك للوظيفة ${jobAr} على KinFeast. سنبلغك بأي تحديث جديد.`,
        ],
        en: [
          "Hello,",
          `The employer viewed your application for ${jobEn} on KinFeast. We will let you know about any update.`,
        ],
      };
  }
};

/**
 * Builds the email that mirrors one notification, or null for the types that
 * stay in-app only.
 */
export const buildNotificationEmail = (
  type: NotificationType,
  recipient: Recipient,
  metadata: Record<string, unknown>,
): MailMessage | null => {
  if (type === "recipe_approved") {
    const title =
      typeof metadata.recipeTitle === "string" ? metadata.recipeTitle : "";
    const body = layout({
      preheader: "تمت الموافقة على وصفتك على KinFeast",
      headingAr: "تمت الموافقة على وصفتك",
      bodyAr: [
        `مرحبًا ${recipient.name}،`,
        `يسرّنا إخبارك بأن وصفتك «${title}» اجتازت المراجعة ونُشرت على KinFeast، وأصبحت متاحة لكل الزوار.`,
        "شكرًا لمساهمتك في الموقع.",
      ],
      ctaAr: "عرض الوصفة",
      headingEn: "Your recipe is approved",
      bodyEn: [
        `Hello ${recipient.name},`,
        `Your recipe "${title}" passed review and is now published on KinFeast, where anyone can find it.`,
        "Thank you for contributing.",
      ],
      ctaEn: "View the recipe",
      url: recipeUrl(metadata),
    });

    return {
      to: recipient.email,
      subject: `تمت الموافقة على وصفتك «${title}» | Your recipe is live`,
      ...body,
    };
  }

  if (type === "recipe_rejected") {
    const title =
      typeof metadata.recipeTitle === "string" ? metadata.recipeTitle : "";
    const id = metadata.recipeId;
    const body = layout({
      preheader: "تحتاج وصفتك إلى تعديل قبل النشر",
      headingAr: "لم تُنشر وصفتك بعد",
      bodyAr: [
        `مرحبًا ${recipient.name}،`,
        `راجعنا وصفتك «${title}» ولم نتمكن من نشرها في هذه المرة.`,
        "يمكنك تعديلها ثم إرسالها للمراجعة مرة أخرى، وسنعود لمراجعتها. وإن كنت ترى أن القرار غير صحيح فتواصل معنا من صفحة الاتصال.",
      ],
      ctaAr: "تعديل الوصفة",
      headingEn: "Your recipe was not published",
      bodyEn: [
        `Hello ${recipient.name},`,
        `We reviewed your recipe "${title}" and could not publish it this time.`,
        "You can edit it and send it for review again, and we will take another look. If you think the decision is wrong, write to us from the contact page.",
      ],
      ctaEn: "Edit the recipe",
      url: id ? `${getAppUrl()}/recipes/${id}/edit` : undefined,
    });

    return {
      to: recipient.email,
      subject: `وصفتك تحتاج تعديلًا | Your recipe needs an edit`,
      ...body,
    };
  }

  if (type === "application_status") {
    const status = typeof metadata.status === "string" ? metadata.status : "";
    const jobTitle =
      typeof metadata.jobTitle === "string" ? metadata.jobTitle : "";
    const wording = applicationWording(status);
    const body = layout({
      preheader: `${wording.ar}: ${jobTitle}`,
      headingAr: wording.ar,
      bodyAr: applicationBody(status, jobTitle).ar,
      ctaAr: "طلباتي",
      headingEn: wording.en,
      bodyEn: applicationBody(status, jobTitle).en,
      ctaEn: "My applications",
      url: `${getAppUrl()}/my-applications`,
    });

    return {
      to: recipient.email,
      subject: `${wording.ar} «${jobTitle}» | ${wording.en}`,
      ...body,
    };
  }

  return null;
};

/**
 * Sends the email side of a notification. It never throws: the notification
 * itself already exists, and mail trouble must not fail the action that
 * produced it.
 */
export const sendNotificationEmail = async (
  type: NotificationType,
  userId: string | number,
  metadata: Record<string, unknown>,
): Promise<void> => {
  try {
    if (!isMailConfigured()) return;

    const recipient = await getRecipient(userId);

    if (!recipient) return;

    const message = buildNotificationEmail(type, recipient, metadata);

    if (!message) return;

    await sendMail(message);
  } catch (error) {
    console.error("Notification email error:", error);
  }
};
