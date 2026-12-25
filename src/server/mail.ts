import nodemailer, { type Transporter } from "nodemailer";
import { APP_NAME } from "@/assets/logo";

let transport: Transporter | undefined;

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

interface Mail {
  to: string;
  subject: string;
  title: string;
  paragraphs: string[];
  action: { label: string; url: string };
  footnote: string;
}

export async function sendMail(m: Mail): Promise<void> {
  if (!process.env.SMTP_URL) throw new Error("SMTP_URL n’est pas définie.");
  transport ??= nodemailer.createTransport(process.env.SMTP_URL);
  const p = (s: string) =>
    `<p style="margin:0 0 16px;font:400 16px/24px Inter,Arial,sans-serif;color:#333330">${escape(s)}</p>`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f7f7f5;padding:36px 12px">
<table role="presentation" align="center" width="100%" style="max-width:528px;background:#fff;border-radius:24px"><tr><td style="padding:36px">
<p style="margin:0 0 24px;font:600 18px/24px 'Plus Jakarta Sans',Arial,sans-serif;color:#da3a3a">${APP_NAME}</p>
<h1 style="margin:0 0 16px;font:600 24px/32px 'Plus Jakarta Sans',Arial,sans-serif;color:#181818">${escape(m.title)}</h1>
${m.paragraphs.map(p).join("\n")}
<p style="margin:24px 0"><a href="${escape(m.action.url)}" style="display:inline-block;background:#da3a3a;color:#fff;border-radius:24px;padding:12px 28px;font:600 16px/24px Inter,Arial,sans-serif;text-decoration:none">${escape(m.action.label)}</a></p>
<p style="margin:0;font:400 13px/20px Inter,Arial,sans-serif;color:#4b4b4b">${escape(m.footnote)}</p>
</td></tr></table></body></html>`;
  await transport.sendMail({
    from: process.env.MAIL_FROM,
    to: m.to,
    subject: m.subject,
    html,
    text: [m.title, ...m.paragraphs, `${m.action.label} : ${m.action.url}`, m.footnote].join("\n\n"),
  });
}
