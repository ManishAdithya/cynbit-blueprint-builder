import type { ReactNode } from "react";

export function Question({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="font-display text-lg font-bold">{title}</legend>
      {hint && <p className="mt-1 text-soft">{hint}</p>}
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

interface ChoiceProps {
  type: "radio" | "checkbox";
  name: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: () => void;
}

/** A real radio or checkbox, so keyboard and screen reader behaviour comes from the browser. */
export function Choice({ type, name, label, hint, checked, onChange }: ChoiceProps) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4 transition-colors hover:border-teal has-checked:border-teal has-checked:bg-mint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal">
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={onChange}
        className="mt-0.5 size-5 shrink-0 accent-teal outline-none"
      />
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-soft">{hint}</span>}
      </span>
    </label>
  );
}
