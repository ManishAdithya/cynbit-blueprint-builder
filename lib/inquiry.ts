import { z } from "zod";
import { answersSchema } from "./answers";

const optionalText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`).default("");

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100, "Keep this under 100 characters"),
  email: z.string().trim().max(200, "Keep this under 200 characters").pipe(z.email("Enter an email like name@company.com")),
  company: optionalText(120),
  note: optionalText(2000),
});

export const inquirySchema = z.object({ answers: answersSchema, contact: contactSchema });

export type Contact = z.infer<typeof contactSchema>;
export type ContactErrors = Partial<Record<keyof Contact, string>>;

export function contactErrors(error: z.ZodError): ContactErrors {
  const out: ContactErrors = {};
  for (const issue of error.issues) {
    const field = issue.path.at(-1) as keyof Contact;
    out[field] ??= issue.message;
  }
  return out;
}
