import type { EmailAdapter, EmailMessage } from "./adapter";

export class ConsoleEmailAdapter implements EmailAdapter {
  readonly name = "console";

  async send(message: EmailMessage): Promise<void> {
    const lines = [
      "",
      "===== [email:console] =====",
      `  to:      ${message.to}`,
      `  subject: ${message.subject}`,
      `  body:    ${(message.text ?? message.html).slice(0, 500)}`,
      "============================",
    ];
    console.log(lines.join("\n"));
  }
}
