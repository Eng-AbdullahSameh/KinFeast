import { getAppUrl } from "../mail/mail.service.js";

export interface NewsletterDraft {
  subjectAr: string;
  subjectEn: string;
  bodyAr: string;
  bodyEn: string;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const paragraphs = (value: string, rtl: boolean): string =>
  value
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(
      (block) =>
        `<p dir="${rtl ? "rtl" : "ltr"}" style="margin:0 0 14px;font-size:15px;line-height:1.75;color:#44403c;text-align:${rtl ? "right" : "left"};">${escapeHtml(block).replace(/\n/g, "<br />")}</p>`,
    )
    .join("");

/**
 * One bilingual newsletter: Arabic (fusha) first, English under it. The
 * subject carries both, because the inbox line is all most people read.
 */
export const renderNewsletter = (
  draft: NewsletterDraft,
): { subject: string; html: string; text: string } => {
  const subject = draft.subjectEn
    ? `${draft.subjectAr} | ${draft.subjectEn}`
    : draft.subjectAr;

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
          ${paragraphs(draft.bodyAr, true)}
          <hr style="margin:24px 0 20px;border:none;border-top:1px solid #e7e5e4;" />
          ${paragraphs(draft.bodyEn, false)}
          <p dir="rtl" style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#a8a29e;text-align:right;">وصلتك هذه الرسالة لأنك اشتركت في القائمة البريدية على KinFeast. يمكنك تجاهلها إن لم تعد ترغب في متابعتنا.</p>
          <p dir="ltr" style="margin:4px 0 0;font-size:12px;line-height:1.6;color:#a8a29e;text-align:left;">You are receiving this because you joined the KinFeast newsletter.</p>
          <p dir="ltr" style="margin:12px 0 0;font-size:12px;text-align:left;"><a href="${escapeHtml(getAppUrl())}" style="color:#f97316;text-decoration:none;">kinfeast.vercel.app</a></p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    draft.bodyAr,
    "",
    "---",
    "",
    draft.bodyEn,
    "",
    "You are receiving this because you joined the KinFeast newsletter.",
    getAppUrl(),
  ].join("\n");

  return { subject, html, text };
};
