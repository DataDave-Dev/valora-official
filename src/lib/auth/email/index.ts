import type { EmailAdapter } from "./adapter";
import { ConsoleEmailAdapter } from "./console-adapter";
import { SmtpEmailAdapter, type SmtpConfig } from "./smtp-adapter";

let cached: EmailAdapter | null = null;

export function getEmailAdapter(): EmailAdapter {
  if (cached) return cached;

  const host = process.env.SMTP_HOST;
  if (host) {
    const config: SmtpConfig = {
      host,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      user: process.env.SMTP_USER ?? "",
      pass: process.env.SMTP_PASS ?? "",
      from: process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "",
    };
    if (process.env.NODE_ENV === "production") {
      console.log(`[email] usando SMTP adapter (${host})`);
    }
    cached = new SmtpEmailAdapter(config);
  } else {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[email] SMTP_HOST no definido en produccion. Usando ConsoleEmailAdapter (los emails no se envian). Define SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS y SMTP_FROM para envio real.",
      );
    }
    cached = new ConsoleEmailAdapter();
  }
  return cached;
}
