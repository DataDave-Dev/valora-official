export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export interface EmailAdapter {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
}
