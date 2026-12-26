# Blueprint Builder

A prototype for [cynbit.in](https://cynbit.in) that turns a few plain questions into a suggested package, an itemised estimate and a project brief.

**[Try it](https://blueprint-builder-prototype.vercel.app)** · **[See an example plan](https://blueprint-builder-prototype.vercel.app/?goal=website&pages=7&needs=cms.payments)** · **[Read the report](docs/REPORT.md)**

![The finished plan](docs/images/plan.png)

This is an unofficial assessment project by Manish Adithya P V. It is not run by Cynbit, and the demo doesn't send or save anything you enter.

## Why

On Cynbit's website package form, ticking add-ons doesn't change the price shown. Visitors also have to know which package they need before they start. The builder works both out from what the visitor wants, using Cynbit's published prices.

## Run it

You need Node.js 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the pricing and API tests |
| `npm run typecheck` | Checks types |
| `npm run build` | Makes a production build |

## Connect it

Set `INQUIRY_WEBHOOK_URL` to have each brief posted as JSON (`reference`, `contact`, `answers`, `brief`) to a CRM or automation tool. Add rate limiting before doing this on a public site.

## Change prices

All prices and the offer end date are in [`lib/catalogue.ts`](lib/catalogue.ts). They were copied from [Cynbit's price page](https://cynbit.in/website-development) on 26 December 2026.
