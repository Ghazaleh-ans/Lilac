import { createTransport } from "nodemailer";

// Without SMTP_URL, the emails go to the Mailpit from compose.yaml, which shows them and sends nothing on.
const transport = createTransport(process.env.SMTP_URL || "smtp://localhost:1025");

export const sendEmail = (to: string, subject: string, text: string): Promise<unknown> =>
  transport.sendMail({ from: process.env.EMAIL_FROM || "Lilac <lilac@example.com>", to, subject, text });
