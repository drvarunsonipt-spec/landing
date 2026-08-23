# PhysioBeats — Global Online Physiotherapy · **V6 Multi-Page**

The PhysioBeats liquid-glass design is now a global, multi-page public website.
The booking flow remains connected to the existing patient management system,
but clinic availability is converted from Asia/Kolkata into the visitor's local
timezone before the patient chooses an appointment.

The site itself is still plain HTML/CSS/JS — no npm, no framework, no build
step. Bookings and availability go to the clinic portal at `PORTAL` in
`script.js`; the `apps-script/` directory is the earlier Google Sheet backend,
kept for reference.

## Why V4 exists

An audit of V3 found the funnel, not the design, was the problem:

| Problem in V3 | Fix in V4 |
|---|---|
| `window.open` fired inside a 600 ms cosmetic `setTimeout`, breaking the user-gesture chain that iOS Safari requires — the site's only conversion action was popup-blocker exposed, and "✓ Opening WhatsApp" was shown *before* anyone knew it worked | The timer is gone. The handoff is synchronous inside the submit handler. |
| Nothing was ever captured — a blocked or abandoned handoff left no trace | Every submission is POSTed to a Sheet *before* the handoff, with `keepalive` so it survives the app switch |
| 10 of 12 WhatsApp links sent identical prefilled text, so CTA attribution was impossible | Every CTA carries `data-cta`; the source is recorded on the booking row |
| A 33-chip time picker in a 208 px inner scroller with ~37 px tap targets | A four-column scroll wheel with 44 px targets that cannot produce an invalid time |
| Three unattributed testimonials and an unsourced ★★★★★ on a medical page | Removed. Replaced by a real-numbers band and reviews that only patients you invite can submit, published only after you approve |
| No canonical, relative OG/JSON-LD image URLs, JSON-LD `url` pointing at `wa.me`, no `FAQPage` schema | All fixed |

## What's new in V6

Every page now carries the same header, mobile menu and footer, and the
booking flow was rebuilt around the assumption that the patient is *not* in
India.

- **International phone field.** The country dialling code is a control of its
  own, defaulted from the visitor's timezone (falling back to their locale) and
  chosen from a full list. The two halves are joined into one E.164 number for
  the WhatsApp message and the recorded booking, a leading national trunk `0`
  is dropped, and a live readout shows the patient exactly what will be dialled.
  A free-text "include your country code" box produced numbers nobody could
  call back.
- **Human timezone names.** Patients saw raw IANA identifiers — `Asia/Calcutta`,
  `America/Argentina/Buenos_Aires`. They now see `India Standard Time (GMT+5:30)`
  and `Eastern Daylight Time (GMT-4)`, resolved at the chosen instant so the
  daylight-saving name is the right one.
- **Both clocks, before committing.** The picker shows the matching clinic time
  under the wheel rather than only afterwards in the message — and suppresses
  it entirely, along with the offset suffix, for a patient already on the
  clinic's clock, where it was pure noise.
- **The picker asks the clinic however it was opened.** Availability used to be
  fetched only when the disclosure's own toggle was clicked. Submitting the
  form without a slot also opens the picker, and that route left the wheel
  offering plain opening hours — including slots already taken.
- **Only a real drag counts as choosing.** `selectIndex()` scrolls the columns
  programmatically whenever the panel opens or rebuilds, and that was being
  read as a choice: merely opening the picker filled in a time the patient had
  never looked at, which then went out as "Preferred".
- **The landing page keeps its own visitors.** Its CTAs pointed at `book.html`
  even though the whole form sits on the page, which threw the visitor out of
  the funnel mid-scroll — and made the service cards' `data-concern` prefill
  dead code, since the select was set and then abandoned. They now scroll to
  `#book`. Cross-page CTAs carry their source in `?src=` instead.
- **No more unsolicited sound.** Wheel detents synthesised an audible click
  through Web Audio for anyone without a vibration motor, so a medical booking
  page beeped at desktop and iOS visitors. Vibration only, where it exists.
- **The reviews feed no longer 405s on every pageview.** It was pointed at the
  POST-only booking endpoint, which answered `405` and logged a CORS error in
  every visitor's console while never showing anything. It has its own
  `REVIEWS_API` constant now, blank until a feed really exists.
- **The public privacy policy no longer carries an internal to-do.** A banner
  addressed to the site owner — "Before you publish this page… have a lawyer
  review it" — was rendering on the live page. It is gone from the page; the
  advice still stands and is recorded below.
- **`404.html`**, breadcrumb / FAQ / practitioner structured data, and one
  cache-busting version across the whole site rather than two.
- **The free-consultation offer is gone.** Every CTA now reads "Book a
  consultation"; the price claims that travelled with it — "no payment", "no
  card", the "Is the first consultation free?" FAQ — are gone from the copy,
  the `<title>`, the Open Graph and Twitter descriptions, the JSON-LD, the
  prefilled WhatsApp message and the legacy Apps Script calendar invite. The
  wheel's own "free" strings meant *unbooked* and now say "available", which
  is what they always meant and can no longer be misread as a price.
- **The header CTA is no longer a blank button on a phone.** Its label sits in
  a span that is `display:none` below 900px, and on the content pages — whose
  button has no icon inside it — that left an empty green rectangle. A short
  "Book" takes over at that width, and an `aria-label` names the link.

## What was new in V5

- **Real public pages** for About, Services, How It Works, Results, Resources,
  FAQ, Booking, Contact, Privacy and Terms, each with its own metadata and
  canonical URL.
- **Global positioning** replaces Pan-India public copy while keeping English
  as the first website language and the existing PhysioBeats brand.
- **Local-time booking** treats every PMS slot as an Asia/Kolkata instant,
  converts it with the browser's IANA timezone and correctly handles local date
  changes and daylight saving.
- **PMS compatibility** keeps the established `date` and `time` fields in IST,
  while adding patient timezone, patient-local time and UTC slot data to the
  booking payload.
- **International WhatsApp handoff** includes both the patient's local time and
  clinic time so the appointment is unambiguous on both sides.

## V4 booking foundations retained

- **A consultation** is the offer everywhere — hero, header, cards, footer.
  The site makes no claim about price. There is no "free", no "no payment",
  no "no card" anywhere in the copy, the metadata or the schema, and the FAQ
  carries no cost question. Fees are whatever you tell the patient on
  WhatsApp once the request arrives.
- **Every booking CTA leads to the form**, not to an empty WhatsApp thread, so
  every conversation starts with the patient's details already in hand. Service
  cards additionally pre-select the matching concern. The one direct WhatsApp
  link is the floating "Ask a question" button, which is for questions rather
  than bookings and opens with an opening line already written.
- **Scroll-wheel date/time picker** — Date · Hour · Minute · AM/PM. The hour
  column is rebuilt from the AM/PM choice, and the minute column from the hour,
  which is what enforces the 6:00 AM–11:00 PM window and hides times that have
  already passed today (60-minute lead). At 11 PM only `:00` remains, so the
  last bookable start is exactly 11:00 PM. Keyboard-operable, `role="listbox"`.
  It sits **behind a collapsed disclosure**: a nested scroll container parked in
  the middle of a long page swallows every thumb drag that lands on it, so on a
  phone the page would stop scrolling and the wheel would spin instead. Collapsed,
  it can only be scrolled deliberately; the summary row shows the chosen slot.
  Each detent fires a short `navigator.vibrate` tick where a motor exists —
  Android Chrome in practice, since iOS Safari has never shipped the Vibration
  API. Nothing is substituted where it doesn't: a booking page has no business
  making noise at a visitor who never asked for any.
- **New fields**: age, gender, WhatsApp number (country code + national
  number, joined into E.164), email (optional — only used to send a calendar
  invite if given), and a required consent checkbox. The WhatsApp number is
  included in the pre-filled message and booking record.
- **Admin panel** with Google sign-in, calendar invites and review moderation —
  see [`apps-script/SETUP.md`](apps-script/SETUP.md).
- **`privacy.html`** — covers the submitted health data, timezone information
  and international processing, with an explicit reminder to obtain legal review.

## ⚠ Before this goes live

1. **`privacy.html` still needs a lawyer.** It is a working draft covering the
   data this site actually collects, not legal advice. Have somebody familiar
   with cross-border health data, India's DPDP Act 2023 and the rules where
   patients live review it, and fill in the grievance email and retention
   period. The warning used to sit on the page itself, in front of patients;
   it belongs here instead.
2. **Confirm the consultation length.** The site states a **30-minute**
   consultation, taken from `consultationMin` in the portal's own slots feed.
   Two lines say it — `index.html` and `book.html`. Change both if the practice
   offers something else.
3. **Set the domain.** The production URL is `https://physiobeats.co.in`; every
   page's canonical, `og:*`, `twitter:*` and JSON-LD already point at it.
4. **Check `PORTAL` in `script.js`** points at the live clinic portal. Without
   it the site still works; bookings just aren't recorded and every time is
   offered. See below.
5. **`REVIEWS_API` and `review.html`'s `API` are both blank.** The review
   system is inert until they point at an endpoint that really exists. Nothing
   breaks meanwhile — the reviews block simply stays hidden.
6. **Keep `assets/og-image-v2.png` available publicly.** It is the 1200×630
   WhatsApp, Open Graph and X link-preview image referenced by the meta tags.
7. **Serve `404.html` as the 404 document** in your host's config; it is not
   automatic on every static host.

## The picker only offers times the clinic actually has free

The date/time wheel used to generate every 15-minute mark between 6 AM and
11:45 PM from nothing but the clock. It now asks the portal, so a slot with a
patient already in it never reaches the wheel and cannot even be enquired
about.

Two constants at the top of `script.js` control it:

```js
var PORTAL    = "https://…";  // the clinic portal. Blank = old behaviour.
var BOOK_WITH = "";           // therapist id. Blank = the first, i.e. the principal.
```

**Only ever one therapist.** Pooling everybody would mean a colleague with an
empty diary makes every hour look free, and nothing would ever show as taken.

**How it hangs together.** `slotOk()` is the single gate every column is built
from — date, hour, minute and AM/PM all derive from it — so consulting the
clinic there is the only change needed. Availability is fetched per date and
cached, and only from the moment somebody first opens the picker: most
visitors never do, and a request on every pageview would be paid for by all of
them.

**It fails open.** If the portal cannot be reached the wheel falls back to the
plain opening window and says so under the picker. A patient who can see no
times at all is a booking lost outright; one who asks for a time already taken
is a message the front desk can answer.

**Nothing sensitive crosses the wire.** The feed returns free gaps and nothing
else — never a name, a phone number, an appointment or even a count of them.
There is no key because there cannot be one: this is public JavaScript, and any
key in it is readable by anyone who opens developer tools. What protects it is
that there is nothing worth taking, plus a 60-day cap and edge caching on the
portal side.

**What this does NOT do.** Two visitors can still ask for the same slot within
seconds of each other, because the page only checks when it loads the times.
Stopping that needs a check at the moment of submission, which is not built —
see `docs/BOOKING-INTEGRATION.md` in the portal repo.

## The one number on the page

The Results section shows a single figure: **1600+ patients treated**, supplied
by the practice. It is deliberately the only claim there. Anything added beside
it must be equally substantiable — unverifiable stats on a medical page carry
the same ASCI / Consumer Protection Act exposure that got V3's fabricated
testimonials removed. `initCounters()` animates it; the real value lives in the
HTML so it is still correct with JS off.

## Files

```
index.html          landing page + inline SVG sprite (all icons)
404.html            not-found page, shared chrome
about.html          clinician and care approach
services.html       detailed service overview
how-it-works.html   international online-care journey
results.html        substantiated results and review policy
resources.html      patient education
faq.html            booking and care questions
book.html           dedicated timezone-aware booking flow
contact.html        international contact route
terms.html          website and online-care terms
styles.css          design system + motion system
pages.css           shared multi-page layouts
script.js           rAF scroll engine, wheel picker, booking form, reviews
page.js             theme, navigation and footer behaviour for content pages
privacy.html        DPDP-facing privacy policy (draft — needs review)
review.html         private review submission, ?t=TOKEN
sitemap.xml         all eleven public URLs
robots.txt          allows everything except review.html
assets/             photos, logo, OG image
apps-script/
  SETUP.md          deploy guide — start here
  public/Code.gs    write-only booking endpoint + approved-reviews feed
  admin/Code.gs     panel logic: confirm, calendar invite, moderation
  admin/Admin.html  the panel UI
```

## Run locally

```bash
python -m http.server 8000
```

## Two things that will bite you if you edit this

**The wheel picker must never use `behavior: "auto"` or CSS `scroll-behavior`.**
A smooth programmatic scroll is cancelled outright by `scroll-snap-type:
mandatory`: the column stays visually stuck on the old value while the state
moves on. `selectIndex()` passes `"instant"` explicitly, and keyboard input
commits an explicit index rather than moving the scroller and reading the
position back. Both are load-bearing, and both are commented in place.

**The booking POST must stay `Content-Type: text/plain;charset=utf-8`.** That
keeps it a CORS "simple request". `application/json` triggers a preflight that
Apps Script cannot answer, and every booking would silently fail to record.

**The wheel must be repositioned when its disclosure opens.** A hidden element
has no layout: `offsetHeight` is 0 and `scrollTo()` does nothing. So while the
panel is collapsed the columns cannot be positioned at all, and `itemH()`
deliberately falls back to 44 rather than dividing by zero and sending every
column to index 0. `setWhenOpen(true)` re-applies each column's scroll position
once the panel is visible — without it, opening the picker would show the right
value in the summary but the wrong rows under the highlight band.

## Inherited from V3

Liquid-glass surfaces, the morphing blob field, the chromatic scroll gradient,
word-by-word hero headline, scroll-reveal variants, photo parallax, the drawn
step connector, hero 3D tilt and magnetic buttons (desktop), the spine
scrollspy, the custom SVG icon family, dark/light theming with a persisted
toggle, and the progressive-enhancement guarantees: content is fully visible
with JS disabled, a 3 s failsafe un-hides everything, and
`prefers-reduced-motion` switches to a static page.
