import { formatRange, type Blueprint } from "@/lib/blueprint";

const rupee = (n: number) => formatRange({ low: n, high: n });

/** The running estimate shown beside the questions and again in the final plan. */
export function Estimate({ blueprint }: { blueprint: Blueprint | null }) {
  if (!blueprint) {
    return <p className="text-soft">Choose what you need and your estimate will build up here.</p>;
  }
  const pick = blueprint.recommended;
  if (!pick) {
    return (
      <>
        <p className="font-display text-2xl font-extrabold">Custom quote</p>
        <p className="mt-2 text-soft">{blueprint.why}</p>
      </>
    );
  }
  return (
    <>
      <p className="font-semibold text-teal">{pick.name}</p>
      <p className="mt-1 font-display text-3xl font-extrabold tracking-tight tabular-nums">{formatRange(pick)}</p>
      <p className="mt-2 text-soft">{blueprint.why}</p>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {pick.items.map((item) => (
          <div key={item.name} className="flex justify-between gap-4 py-2.5">
            <dt>{item.name}</dt>
            <dd className="text-right font-semibold tabular-nums">{formatRange(item)}</dd>
          </div>
        ))}
        {pick.customQuote.map((name) => (
          <div key={name} className="flex justify-between gap-4 py-2.5">
            <dt>{name}</dt>
            <dd className="text-right font-semibold">Custom quote</dd>
          </div>
        ))}
        {blueprint.care && (
          <div className="flex justify-between gap-4 py-2.5">
            <dt>{blueprint.care.name}, after launch</dt>
            <dd className="text-right font-semibold whitespace-nowrap tabular-nums">{rupee(blueprint.care.monthly)} a month</dd>
          </div>
        )}
      </dl>
      <p className="mt-3 text-sm text-soft">
        {pick.openEnded && "A plus sign means the price starts there. "}
        {blueprint.regularPrice &&
          `Uses the launch price for ${pick.name} (regular ${rupee(blueprint.regularPrice)}), for the first 10 clients until 31 January 2027. `}
        GST, domain and hosting are extra.
      </p>
    </>
  );
}
