import { createTransport } from "nodemailer";

// Without SMTP_URL, the emails go to the Mailpit from compose.yaml, which shows them and sends nothing on.
const transport = createTransport(process.env.SMTP_URL || "smtp://localhost:1025");

/** The same text in HTML, from right to left, because plain text can't set a direction. */
export function rtlHtml(text: string) {
  const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  return `<div dir="rtl">${safe.replace(/https?:\S+/g, '<a href="$&" dir="ltr">$&</a>').replace(/\n/g, "<br>")}</div>`;
}

export const sendEmail = (to: string, subject: string, text: string, direction: "ltr" | "rtl"): Promise<unknown> =>
  transport.sendMail({ from: process.env.EMAIL_FROM || "Lilac <lilac@example.com>", to, subject, text, html: direction === "rtl" ? rtlHtml(text) : undefined });
