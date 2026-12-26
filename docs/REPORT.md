# Blueprint Builder: technical report

**Manish Adithya P V** · Full Stack Developer Intern assessment · 26 December 2026

- Live prototype: https://blueprint-builder-prototype.vercel.app
- Example plan: https://blueprint-builder-prototype.vercel.app/?goal=website&pages=7&needs=cms.payments
- Source code: https://github.com/ManishAdithya/cynbit-blueprint-builder

## Summary

Cynbit publishes clear prices for websites, but a visitor can't find out what their own project would cost. The Blueprint Builder asks a few plain questions, then gives the visitor a suggested package, an itemised estimate and a brief to send. The sales team gets a scoped enquiry instead of an empty message box.

![The finished plan: package, itemised estimate and alternatives](images/plan.png)

## The problem

I went through the public pages of cynbit.in on 26 December 2026 as a prospective client, then looked at the markup and behaviour as a developer.

| What I found | Why it matters |
| --- | --- |
| On `/website-development`, ticking add-ons does not change the price. With Business Website, Blog/CMS (₹2,999 onwards) and Payment gateway (₹2,499 onwards) selected, the summary still shows **₹9,999**. The published prices add up to at least **₹15,497**. | The client meets the real figure later, during the sales conversation. |
| The same form asks the client to choose a package first. | A first-time buyer knows they need "about five pages and a blog", not which package that is. |
| "Start discovery" on the homepage leads to `/contact`, where the project is described in one open message box. | The team has to ask for the scope before it can reply usefully. |
| On `/contact`, none of the five form labels is linked to its field. Lighthouse also reports heading order and list structure problems, and scores accessibility 90. | Clicking a label does nothing, and screen readers fall back on placeholder text. |

Some things already work well. The inquiry forms on `/services` change with the service, and the price page is open about terms. The gap is between those prices and a visitor's own project.

**To reproduce the price issue:** open `/website-development`, scroll to "Reserve Your Launch Offer Slot", tick two add-ons and watch the Selected Summary.

### Why I chose this

I also considered fixing the contact form's accessibility on its own and adding a chatbot. The first is worth doing but small. A chatbot could state a wrong price. The estimate gap sits at the point where a visitor decides whether to get in touch, and Cynbit's own published prices are enough to close it.

## The solution

1. **Goal.** Six choices, from a business website to cloud work.
2. **Scope.** Questions in everyday words, such as "Edit pages or a blog yourself" for a CMS. The estimate updates with each answer.
3. **Timing.** When to start, and who looks after the site afterwards.
4. **Plan.** The suggested package and the reason for it, the other packages priced for the same scope, payment stages, related case studies, and a brief to copy, print, share or send.

### How the package is chosen

- Rule out any package missing a feature that isn't sold as an add-on. Launch has no analytics, for example, and only Business Pro has advanced SEO.
- Price what's left, including extra pages and add-ons.
- Pick the lowest **worst-case** total. Extra pages cost ₹750 to ₹1,500 each, so a cheap base with many extras can end up dearer than the next package.

For seven pages, Launch could cost ₹7,999 to ₹10,999 and Business is a flat ₹9,999. The builder picks Business and says that Launch could start lower.

### Honest numbers

- Every price comes from Cynbit's page and sits in one file, `lib/catalogue.ts`.
- AI, marketing and cloud work have no published price, so the builder says "Custom quote" and collects the scope.
- Prices published as "onwards" keep a plus sign all the way through to the total.
- Launch prices switch to regular prices after 31 January 2027, India time.

## Technical choices

| Choice | Reason |
| --- | --- |
| Next.js, React and TypeScript | cynbit.in already runs on Next.js, so the builder can move across as a component and one route. |
| Tailwind CSS | It is listed in Cynbit's stack. The colours and typefaces match the live site. |
| Rules, not an AI model | Prices must be exact, repeatable and testable. |
| Zod | One schema checks the form, shared links and API requests. |
| Vitest | Fast tests for the pricing rules, where a mistake would cost the most. |
| No database | The demo doesn't need to keep anyone's details. |

## Implementation

```
lib/catalogue.ts            Published prices and offer end date
lib/answers.ts              Questions, validation and shareable links
lib/blueprint.ts            Package choice, estimate, payment stages, brief
lib/inquiry.ts              Contact field validation
app/api/inquiries/route.ts  Checks the request and rebuilds the estimate
components/                 The four steps, running estimate and final plan
tests/                      Pricing and API tests
```

- **The server doesn't trust the browser's price.** The API accepts answers only and calculates the estimate again with the same code. A request with an added `total: 1` still returns the correct figure.
- **Links contain no personal details.** A shared link holds the project answers only. Broken or edited links open an empty builder.
- **Delivery is one setting.** Set `INQUIRY_WEBHOOK_URL` and each brief is posted to a CRM, Slack or email service. If delivery fails, the client is told and can try again.
- **Accessibility is built in.** It uses native radios, checkboxes and labels. Focus moves to each new step and to the first field with an error, and estimate changes are announced to screen readers.

## Results

| Check | Result |
| --- | --- |
| Automated tests | 26 passing. One checks all 5,120 website combinations and confirms the pick never has a higher worst case than an alternative. |
| Accessibility (Lighthouse) | **100** on the finished plan. The current `/contact` page scores 90. |
| Mobile performance (Lighthouse, 3 runs) | 99, 100 and 98 |
| Largest Contentful Paint | 0.9 to 1.0 s |
| Layout shift | 0 |
| Page weight | 238 KiB |
| Same scope as the price example | ₹15,497+ shown, compared with ₹9,999 on the live form |

I also went through the flow in a browser at desktop and phone widths, including form errors, sending a brief and opening a shared link.

Lighthouse results are lab measurements. The two accessibility scores compare different pages, so they show the standard each one meets, not a like-for-like speed or conversion gain.

## Limits

- **No effect on enquiries has been measured.** That needs real visitors.
- **The demo sends nothing to Cynbit and saves nothing.** The page says so before and after sending. The webhook path is tested with a simulated service, not a real CRM.
- **Prices are a copy** from 26 December 2026, and must be updated if Cynbit changes them.
- **One price needs confirming.** Business Website lists CMS as "optional" without saying if it costs extra. The builder charges the add-on rate.
- The builder can't tell how many of the 10 launch offer places are left.
- The public API has no rate limit yet. It needs one before a webhook is connected.

## Next steps

1. Link "Start discovery" to the builder and connect the webhook.
2. Compare enquiries from the builder and the current contact form: how many are completed, and how many lead to a call.
3. Use the same price file for `/website-development`, so its summary includes add-ons too.
