import nodemailer from "nodemailer";
import { queryOne } from "@db/index";

interface SmtpSettings {
  store_name: string;
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  smtp_pass: string;
  smtp_from: string;
  smtp_name: string;
  smtp_secure: string;
}

export async function sendMail(to: string, subject: string, html: string): Promise<boolean> {
  if (!to) return false;
  const cfg = await queryOne<SmtpSettings>(
    "SELECT store_name, smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from, smtp_name, smtp_secure FROM settings LIMIT 1"
  );
  if (!cfg || !cfg.smtp_host || !cfg.smtp_user || !cfg.smtp_pass) {
    return false;
  }

  const port = Number(cfg.smtp_port || 587);
  const transporter = nodemailer.createTransport({
    host: cfg.smtp_host,
    port,
    secure: port === 465 || cfg.smtp_secure === "ssl",
    auth: {
      user: cfg.smtp_user,
      pass: cfg.smtp_pass,
    },
  });

  await transporter.sendMail({
    from: `"${cfg.smtp_name || cfg.store_name || "Mediqora Remedies"}" <${cfg.smtp_from || cfg.smtp_user}>`,
    to,
    subject,
    html,
  });
  return true;
}
