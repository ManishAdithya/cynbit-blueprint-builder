import { createBlueprint, writeBrief } from "@/lib/blueprint";
import { contactErrors, inquirySchema } from "@/lib/inquiry";

const MAX_BODY = 10_000;

/**
 * Takes answers and contact details, never a price. The estimate is worked out
 * again here, so an edited request cannot produce a brief with a made-up total.
 */
export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > MAX_BODY) return Response.json({ error: "That request is too large." }, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return Response.json({ error: "The request was not valid JSON." }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "Check the highlighted fields.", fields: contactErrors(parsed.error) },
      { status: 422 },
    );
  }

  const { answers, contact } = parsed.data;
  const now = new Date();
  const brief = writeBrief(answers, createBlueprint(answers, now), contact.note);
  const reference = `BP-${now.toISOString().slice(2, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

  // Without a webhook (as in the public demo) nothing is stored or sent, and the UI says so.
  const webhook = process.env.INQUIRY_WEBHOOK_URL;
  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, contact, answers, brief }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Webhook answered ${res.status}`);
    } catch (error) {
      console.error("Inquiry delivery failed", reference, error instanceof Error ? error.message : error);
      return Response.json({ error: "We couldn't send your brief. Please try again." }, { status: 502 });
    }
  }

  return Response.json({ reference, brief, delivered: Boolean(webhook) }, { status: 201 });
}
