# WA Academic Software Requests

One app with two faces on the same data: a teacher-facing software catalog and
an approver-facing request review dashboard, for Woodward Academy.

Built on [Fling](https://flingit.io) — Vite + React + TypeScript, React Router,
plain CSS driven by design tokens.

## Run it

```bash
npm install
npm start          # Vite on :5173, Fling worker on :3210
```

That is all it takes. The app ships in **mock mode** — it reads seeded fixtures
from `src/react-app/mockData.ts`, makes no network call, and exercises every
path in the workflow including writes. Submitting a request, recording a
decision, confirming a renewal and editing the catalog all work; they just live
in memory until you reload.

```bash
npm run build      # type-check + production build to dist/client
npx fling it       # deploy
```

## Pointing it at the live backend

Exactly one file knows where data comes from: `src/react-app/dataSource.ts`.
Nothing else in the app fetches. To go live, set two environment variables and
rebuild — no code changes:

```bash
VITE_MODE=live
VITE_ENDPOINT=https://script.google.com/macros/s/<deployment-id>/exec
```

The live source is the Apps Script web app in `backend/Code.gs`, which serves
the exact JSON shape declared in `src/react-app/domain.ts`. Deploy it as:

- **Execute as:** User accessing the web app — this is what gives real identity
- **Who has access:** Anyone within Woodward Academy

Then paste the `/exec` URL into `VITE_ENDPOINT`.

One thing to check when you first switch over: `dataSource.ts` sends
`credentials: 'include'` cross-origin to `script.google.com`. Apps Script web
apps redirect to `googleusercontent.com` to serve the response, so if the
browser drops the session on that hop you will see an empty `me` payload rather
than an error. If that happens, the usual fix is to serve the app from the same
Apps Script deployment (HtmlService) instead of a separate origin.

## The contract

Three files are the contract and are used verbatim, exactly as supplied:

| File | What it holds |
|---|---|
| `src/react-app/domain.ts` | Types and **every business rule**. Not modified, not re-implemented. |
| `src/react-app/dataSource.ts` | The only module that fetches. Components call `DATA.*`. |
| `src/react-app/mockData.ts` | Seeded fixtures covering every path. |

Components never compute a rule inline. Status comes from `statusOf()`, the
applicable gates from `gatesFor()`, the rail from `railFor()`, the lane from
`laneFor()`, the review options from `decisionsFor()`, the precedent banner from
`precedentFor()`, the spend pivot from `ledgerPivot()`.

**Cost never determines routing.** A free tool where students log in is
Elevated. A paid staff-only tool is Standard. `laneFor()` encodes that, and the
form says so out loud where a teacher can read it.

### What was added around the contract

- `src/react-app/theme.css` — the brand. Every color, font, radius and shadow in
  the app is a token declared here; no component writes a literal hex. The
  palette and the Montserrat / Georgia pairing come from the approver emails in
  `backend/Code.gs`. Includes the `.rail` / `.seg[data-s]` rules.
- `src/react-app/lib/catalog.ts` — catalog search, division matching, and
  `endorsedAltFor()`, the client-side mirror of the server's endorsed-alternative
  lookup in `Code.gs`. It exists so the request form can show the lane live,
  before the server has seen the submission. Declared once, imported everywhere.
- `src/react-app/lib/queries.ts` — list shaping for the approver screens
  (visibility, contested, sorting), all delegating to `domain.ts`.
- `src/react-app/lib/nextStep.ts` — turns a status into the sentence a teacher
  needs. Chooses wording only; never computes status.

## Screens

**Faculty**

| Route | |
|---|---|
| `/` | Catalog. Search by name or by need; endorsed ranks first and looks different. The request path appears **only** after a search returns no endorsed match, and carries the search term forward. |
| `/tool/:id` | Tool detail — what it is, who it is for, and how to get access. |
| `/request` | Request form. Branching: a free tool asks nine questions, a purchase asks fourteen. Lane and reviewing gates shown live as you fill it in. |
| `/my-requests` | Your submissions, status in plain language, and the actual next step. |

**Approver**

| Route | |
|---|---|
| `/waiting` | Requests where *your* gate has recorded nothing. The daily view. |
| `/queue` | Everything you can see. Filter by lane, division, status. Contested sorts to the top with how long it has been open. |
| `/request/:id` | Precedent banner above everything else, then the submission, then every gate's decision with reviewer and date, then your decision entry. **A denial cannot be submitted without a reason code.** |
| `/contested` | Deliberation queue, oldest first. |

**Academic Software only**

| Route | |
|---|---|
| `/renewals` | Ledger by renewal date, with DPA status and the renewal call. |
| `/spend` | Tool × fiscal year pivot from `ledgerPivot()`, duplicate buys flagged red. |
| `/catalog-admin` | The only write path into the catalog. |

## The gate rail

A segmented bar on every request row and detail header, from `railFor()`. The
**segment count equals the number of applicable gates**, so the lane is readable
without a label:

- 1 segment → Endorsed match
- 2 segments → Standard
- 4 segments → Elevated

Each segment is colored by `segStateOf()` and carries a tooltip naming its gate
and decision, plus an `aria-label` on the rail summarizing all of them.

## Previewing the other face

The header has a **Preview as** control. This is a demo affordance, not part of
the data contract: the seeded snapshot signs you in as Academic Software, which
can see every screen, so previewing as a teacher or a principal is the only way
to walk the faculty side without a live backend. It re-renders the app for that
identity using `canSee()` from `domain.ts` and persists across reloads in
`sessionStorage`.

In live mode the server derives identity from the Google session and enforces
visibility itself — `canSee()` in the client is convenience, not security. If
you do not want the control in production, delete the `.whoami` block in
`App.tsx`; nothing else depends on it.

## Quality floor

- Responsive to mobile — principals approve from a phone. Verified with no
  horizontal overflow at 390px on every screen; on a phone the routing panel
  moves *above* the request form so the lane is visible while you answer.
- Visible keyboard focus on every interactive element.
- Semantic headings, real `<label>`s, `<fieldset>`/`<legend>` for grouped
  choices, table captions, `aria-invalid` on failed fields, `role="alert"` on
  errors.
- Loading, error and empty states for every data call.
- `prefers-reduced-motion` respected.

## Known gaps

- `PRD.md` was not supplied with the build materials, so §10's acceptance
  criteria could not be checked off item by item. This was built to the build
  prompt itself; the behaviors it names are all present and were verified in a
  browser.
- Montserrat loads from Google Fonts. If Woodward's network filters that, the
  fallback stack takes over cleanly — or self-host the font files in `public/`
  and swap the `<link>` in `index.html`.
