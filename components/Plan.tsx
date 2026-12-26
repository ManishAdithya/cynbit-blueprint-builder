"use client";

import { useState, type FormEvent } from "react";
import { TIMING, toQuery, type Answers } from "@/lib/answers";
import { describeScope, formatRange, writeBrief, type Blueprint } from "@/lib/blueprint";
import { contactErrors, contactSchema, type Contact, type ContactErrors } from "@/lib/inquiry";
import { Estimate } from "./Estimate";

export function Plan({ answers, blueprint }: { answers: Answers; blueprint: Blueprint }) {
  const pick = blueprint.recommended;
  const others = [
    ...blueprint.alternatives.map((o) => ({ name: o.name, result: formatRange(o) })),
    ...blueprint.rejected.map((r) => ({ name: r.name, result: r.reason })),
  ];

  return (
    <>
      <div className="rounded-3xl bg-white p-6 lg:hidden">
        <Estimate blueprint={blueprint} />
      </div>

      <div>
        <h3 className="font-display text-lg font-bold">What you asked for</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {[...describeScope(answers), TIMING[answers.timing]].map((item) => (
            <li key={item} className="rounded-full bg-mint px-4 py-1.5 font-semibold text-teal-dark">
              {item}
            </li>
          ))}
        </ul>
        {pick && <p className="mt-3 text-soft">{pick.name} includes: {pick.summary}</p>}
      </div>

      {others.length > 0 && (
        <div>
          <h3 className="font-display text-lg font-bold">Other packages for the same scope</h3>
          <dl className="mt-3 divide-y divide-line border-y border-line">
            {others.map((o) => (
              <div key={o.name} className="flex justify-between gap-4 py-2.5">
                <dt>{o.name}</dt>
                <dd className="text-right tabular-nums text-soft">{o.result}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {pick && (
        <div>
          <h3 className="font-display text-lg font-bold">When you pay</h3>
          <ol className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {blueprint.milestones.map((m) => (
              <li key={m.label} className="rounded-2xl border border-line bg-white p-4">
                <span className="block text-sm text-soft">{m.percent}%</span>
                <span className="block font-bold tabular-nums">{formatRange({ ...m, openEnded: pick.openEnded })}</span>
                <span className="block text-sm">{m.label}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {blueprint.caseStudies.length > 0 && (
        <div>
          <h3 className="font-display text-lg font-bold">Similar work by Cynbit</h3>
          <ul className="mt-3 space-y-2">
            {blueprint.caseStudies.map((c) => (
              <li key={c.url}>
                <a className="font-semibold text-teal underline underline-offset-4" href={c.url}>
                  {c.client}: {c.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Share answers={answers} blueprint={blueprint} />
      <Send answers={answers} />
    </>
  );
}

const outline = "rounded-full border border-line bg-white px-5 py-2.5 font-bold transition-colors hover:border-teal";

function Share({ answers, blueprint }: { answers: Answers; blueprint: Blueprint }) {
  const [status, setStatus] = useState("");

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(done);
    } catch {
      setStatus("Your browser blocked copying. Use Print instead.");
    }
  }

  return (
    <div className="no-print">
      <h3 className="font-display text-lg font-bold">Share it with your team</h3>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <button
          type="button"
          className={outline}
          onClick={() =>
            copy(`${window.location.origin}${window.location.pathname}?${toQuery(answers)}`, "Link copied.")
          }
        >
          Copy link
        </button>
        <button type="button" className={outline} onClick={() => copy(writeBrief(answers, blueprint), "Brief copied.")}>
          Copy brief
        </button>
        <button type="button" className={outline} onClick={() => window.print()}>
          Print
        </button>
      </div>
      <p role="status" className="mt-2 min-h-6 text-soft">
        {status}
      </p>
    </div>
  );
}

type SendState =
  | { kind: "idle" | "sending" }
  | { kind: "error"; message: string }
  | { kind: "done"; reference: string; brief: string; delivered: boolean };

const FIELDS = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "company", label: "Company (optional)", type: "text", autoComplete: "organization" },
] as const;

const field = "mt-1.5 w-full rounded-2xl border border-line bg-field px-4 py-3 aria-invalid:border-danger";

function Send({ answers }: { answers: Answers }) {
  const [state, setState] = useState<SendState>({ kind: "idle" });
  const [errors, setErrors] = useState<ContactErrors>({});

  function showErrors(form: HTMLFormElement, found: ContactErrors) {
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const contact = contactSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!contact.success) return showErrors(form, contactErrors(contact.error));

    setErrors({});
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, contact: contact.data }),
      });
      const data = await res.json();
      if (res.ok) return setState({ kind: "done", ...data });
      if (data.fields) showErrors(form, data.fields);
      setState({ kind: "error", message: data.error });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Check your connection and try again." });
    }
  }

  if (state.kind === "done") {
    return (
      <div role="status" className="rounded-3xl bg-mint p-6">
        <h3 className="font-display text-lg font-bold">
          {state.delivered ? "Your brief is on its way" : "Your brief is ready"}
        </h3>
        <p className="mt-1">
          Reference {state.reference}.{" "}
          {!state.delivered && "This is a demo, so nothing was sent to Cynbit and your details were not saved."}
        </p>
        <h4 className="mt-5 font-bold">What the sales team would receive</h4>
        <pre className="mt-2 rounded-2xl bg-white p-4 font-sans text-sm leading-relaxed whitespace-pre-wrap">
          {state.brief}
        </pre>
      </div>
    );
  }

  const error = (name: keyof Contact) =>
    errors[name] && (
      <span id={`${name}-error`} className="mt-1 block text-sm font-semibold text-danger">
        {errors[name]}
      </span>
    );
  const describe = (name: keyof Contact) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form noValidate onSubmit={submit} className="no-print rounded-3xl bg-white p-6">
      <h3 className="font-display text-lg font-bold">Send the brief</h3>
      <p className="mt-1 text-soft">
        Your answers go with it. In this demo, nothing reaches Cynbit and your details aren&apos;t saved.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.name} className={f.name === "company" ? "sm:col-span-2" : undefined}>
            <label htmlFor={f.name} className="font-semibold">
              {f.label}
            </label>
            <input id={f.name} name={f.name} type={f.type} autoComplete={f.autoComplete} className={field} {...describe(f.name)} />
            {error(f.name)}
          </div>
        ))}
        <div className="sm:col-span-2">
          <label htmlFor="note" className="font-semibold">
            Anything to add? (optional)
          </label>
          <textarea id="note" name="note" rows={3} className={field} {...describe("note")} />
          {error("note")}
        </div>
      </div>
      {state.kind === "error" && (
        <p role="alert" className="mt-4 font-semibold text-danger">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={state.kind === "sending"}
        className="mt-5 rounded-full bg-teal px-7 py-3 font-bold text-white transition-colors hover:bg-teal-dark disabled:opacity-70"
      >
        {state.kind === "sending" ? "Sending…" : "Send brief"}
      </button>
    </form>
  );
}
