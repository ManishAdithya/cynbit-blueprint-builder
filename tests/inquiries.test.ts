import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/inquiries/route";

const contact = { name: "Test Person", email: "test@example.com" };
const send = (body: unknown) =>
  POST(
    new Request("http://localhost/api/inquiries", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/inquiries", () => {
  it("returns a reference and brief, and admits nothing was delivered without a webhook", async () => {
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "");
    const res = await send({ answers: { goal: "website", pages: 3 }, contact });
    const data = await res.json();
    expect(res.status).toBe(201);
    expect(data.reference).toMatch(/^BP-\d{6}-[0-9A-F]{6}$/);
    expect(data.brief).toContain("Suggested package: Launch Website");
    expect(data.delivered).toBe(false);
  });

  it("includes the client's note in the brief", async () => {
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "");
    const res = await send({ answers: { goal: "ai" }, contact: { ...contact, note: "We use Tally." } });
    expect((await res.json()).brief).toContain("Note from the client\nWe use Tally.");
  });

  it("ignores a price sent by the client", async () => {
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "");
    const res = await send({ answers: { goal: "webapp", low: 1, total: 1 }, contact, total: 1 });
    // Either price can apply, depending on whether the launch offer has ended.
    expect((await res.json()).brief).toMatch(/Total: ₹(35,000|59,999)\+/);
  });

  it("explains which contact fields are wrong", async () => {
    const res = await send({ answers: { goal: "ai" }, contact: { name: " ", email: "nope" } });
    expect(res.status).toBe(422);
    expect((await res.json()).fields).toEqual({
      name: "Enter your name",
      email: "Enter an email like name@company.com",
    });
  });

  it("rejects bad JSON, unknown goals and oversized bodies", async () => {
    expect((await send("{")).status).toBe(400);
    expect((await send({ answers: { goal: "yacht" }, contact })).status).toBe(422);
    expect((await send("x".repeat(10_001))).status).toBe(413);
  });

  it("sends the brief to the webhook when one is set", async () => {
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "https://hooks.example.com/x");
    const fetchMock = vi.fn().mockResolvedValue(new Response("ok"));
    vi.stubGlobal("fetch", fetchMock);
    const res = await send({ answers: { goal: "ai", focus: ["voice"] }, contact });
    expect((await res.json()).delivered).toBe(true);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ contact, answers: { focus: ["voice"] } });
  });

  it("reports a failed delivery instead of claiming success", async () => {
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "https://hooks.example.com/x");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("no", { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await send({ answers: { goal: "ai" }, contact })).status).toBe(502);
  });
});
