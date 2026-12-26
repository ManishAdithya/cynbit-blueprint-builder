import { Builder } from "@/components/Builder";

export default function Home() {
  return (
    <>
      <p className="no-print bg-peach px-5 py-2 text-center text-sm text-peach-ink">
        Unofficial prototype by Manish Adithya P V for a Cynbit internship assessment.{" "}
        <a className="font-bold underline underline-offset-2" href="https://cynbit.in">
          Visit the real site
        </a>
      </p>
      <main className="mx-auto max-w-6xl px-5 pt-8 pb-32 sm:px-8 sm:pt-12 lg:pb-16">
        <h1 className="max-w-3xl font-display text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
          Plan your project and see what it costs
        </h1>
        <p className="mt-3 max-w-xl text-lg text-soft">
          Answer a few questions to get a suggested package, an itemised estimate and a brief you can send.
        </p>
        <Builder />
      </main>
    </>
  );
}
