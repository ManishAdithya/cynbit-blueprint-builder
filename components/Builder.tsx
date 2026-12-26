"use client";

import { useEffect, useRef, useState } from "react";
import {
  FOCUS,
  GOALS,
  MAX_PAGES,
  NEEDS,
  NEEDS_BY_GOAL,
  STARTING,
  TIMING,
  UPKEEP,
  answersSchema,
  fromQuery,
  isPriced,
  toQuery,
  type Answers,
  type Focus,
  type Goal,
} from "@/lib/answers";
import { createBlueprint, formatRange } from "@/lib/blueprint";
import { Choice, Question } from "./Choice";
import { Estimate } from "./Estimate";
import { Plan } from "./Plan";

const STEPS = ["Goal", "Scope", "Timing", "Your plan"];

const entries = <T extends object>(o: T) => Object.entries(o) as [keyof T & string, T[keyof T]][];
const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);

export function Builder() {
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // A shared link opens straight on the finished plan.
  useEffect(() => {
    const shared = fromQuery(window.location.search);
    if (shared) {
      setAnswers(shared);
      setStep(3);
    }
  }, []);

  // Keep the address in step with the plan, so copying it from the browser also works.
  useEffect(() => {
    if (answers && step === 3) window.history.replaceState(null, "", `?${toQuery(answers)}`);
  }, [answers, step]);

  // Move focus to the new step so keyboard and screen reader users are not left behind.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  const blueprint = answers ? createBlueprint(answers, new Date()) : null;
  const update = (change: Partial<Answers>) => answers && setAnswers({ ...answers, ...change });

  function go(next: number) {
    moved.current = true;
    setStep(next);
  }

  function chooseGoal(goal: Goal) {
    // Parsing drops answers that do not belong to the new goal.
    setAnswers(answersSchema.parse({ ...answers, goal }));
  }

  function restart() {
    window.history.replaceState(null, "", window.location.pathname);
    setAnswers(null);
    go(0);
  }

  const total = blueprint?.recommended ? formatRange(blueprint.recommended) : blueprint ? "Custom quote" : null;

  return (
    <div className="mt-8 grid items-start gap-8 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
      <section aria-labelledby="step-title">
        <p className="no-print text-sm font-semibold text-teal">
          Step {step + 1} of {STEPS.length}
        </p>
        <h2
          id="step-title"
          ref={heading}
          tabIndex={-1}
          className="scroll-mt-6 font-display text-2xl font-extrabold tracking-tight outline-none"
        >
          {STEPS[step]}
        </h2>

        <div className="mt-6 space-y-9">
          {step === 0 && (
            <Question title="What do you need?">
              {entries(GOALS).map(([id, goal]) => (
                <Choice
                  key={id}
                  type="radio"
                  name="goal"
                  {...goal}
                  checked={answers?.goal === id}
                  onChange={() => chooseGoal(id)}
                />
              ))}
            </Question>
          )}

          {step === 1 && answers && <Scope answers={answers} update={update} />}

          {step === 2 && answers && (
            <>
              <Question title="When do you want to start?">
                {entries(TIMING).map(([id, label]) => (
                  <Choice
                    key={id}
                    type="radio"
                    name="timing"
                    label={label}
                    checked={answers.timing === id}
                    onChange={() => update({ timing: id })}
                  />
                ))}
              </Question>
              {isPriced(answers.goal) && (
                <Question title="Who looks after it once it's live?">
                  {entries(UPKEEP).map(([id, { label }]) => (
                    <Choice
                      key={id}
                      type="radio"
                      name="upkeep"
                      label={label}
                      checked={answers.upkeep === id}
                      onChange={() => update({ upkeep: id })}
                    />
                  ))}
                </Question>
              )}
            </>
          )}

          {step === 3 && answers && blueprint && <Plan answers={answers} blueprint={blueprint} />}
        </div>

        <div className="no-print mt-9 flex flex-wrap gap-3">
          {step > 0 && (
            <button type="button" className={secondary} onClick={() => go(step - 1)}>
              Back
            </button>
          )}
          {step < 3 && (
            <button type="button" className={primary} disabled={!answers} onClick={() => go(step + 1)}>
              {step === 2 ? "See your plan" : "Continue"}
            </button>
          )}
          {step === 3 && (
            <button type="button" className={secondary} onClick={restart}>
              Start again
            </button>
          )}
        </div>
      </section>

      <aside aria-label="Your estimate" className="hidden rounded-3xl bg-white p-6 lg:sticky lg:top-6 lg:block">
        <Estimate blueprint={blueprint} />
      </aside>

      {step < 3 && total && (
        <div className="no-print fixed inset-x-0 bottom-0 flex items-center justify-between gap-4 border-t border-line bg-white px-5 py-3 lg:hidden">
          <span className="text-sm text-soft">{blueprint?.recommended?.name ?? "Your estimate"}</span>
          <span className="font-display text-lg font-extrabold tabular-nums">{total}</span>
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {step < 3 && total ? `Estimate: ${total}` : ""}
      </p>
    </div>
  );
}

const base = "rounded-full px-7 py-3 font-bold transition-colors disabled:cursor-not-allowed";
const primary = `${base} bg-teal text-white hover:bg-teal-dark disabled:bg-line disabled:text-soft`;
const secondary = `${base} border border-line bg-white hover:border-teal`;

function Scope({ answers, update }: { answers: Answers; update: (change: Partial<Answers>) => void }) {
  if (!isPriced(answers.goal)) {
    return (
      <Question title="What would help most?" hint="Pick any that apply.">
        {entries(FOCUS)
          .filter(([, f]) => f.goal === answers.goal)
          .map(([id, f]) => (
            <Choice
              key={id}
              type="checkbox"
              name="focus"
              label={f.label}
              checked={answers.focus.includes(id)}
              onChange={() => update({ focus: toggle<Focus>(answers.focus, id) })}
            />
          ))}
      </Question>
    );
  }

  return (
    <>
      {answers.goal === "website" && (
        <div>
          <label htmlFor="pages" className="font-display text-lg font-bold">
            How many pages?
          </label>
          <p id="pages-hint" className="mt-1 text-soft">
            Home, About, Services and Contact would be 4.
          </p>
          <div className="mt-3 flex items-center gap-5">
            <input
              id="pages"
              type="range"
              min={1}
              max={MAX_PAGES}
              value={answers.pages}
              aria-describedby="pages-hint"
              onChange={(e) => update({ pages: Number(e.target.value) })}
              className="h-8 w-full accent-teal"
            />
            <output htmlFor="pages" className="w-10 text-right font-display text-2xl font-extrabold tabular-nums">
              {answers.pages}
            </output>
          </div>
        </div>
      )}

      {answers.goal === "store" && (
        <Question title="How many products?">
          <Choice
            type="radio"
            name="products"
            label="Up to 25"
            checked={answers.products === "upto25"}
            onChange={() => update({ products: "upto25" })}
          />
          <Choice
            type="radio"
            name="products"
            label="More than 25"
            checked={answers.products === "over25"}
            onChange={() => update({ products: "over25" })}
          />
        </Question>
      )}

      <Question title="Anything else it should do?" hint="Pick any that apply.">
        {NEEDS_BY_GOAL[answers.goal].map((id) => (
          <Choice
            key={id}
            type="checkbox"
            name="needs"
            {...NEEDS[id]}
            checked={answers.needs.includes(id)}
            onChange={() => update({ needs: toggle(answers.needs, id) })}
          />
        ))}
      </Question>

      <Question title="Where are you starting from?">
        {entries(STARTING).map(([id, label]) => (
          <Choice
            key={id}
            type="radio"
            name="starting"
            label={label}
            checked={answers.starting === id}
            onChange={() => update({ starting: id })}
          />
        ))}
      </Question>
    </>
  );
}
