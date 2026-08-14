/**
 * Backend worker.
 *
 * This app deliberately has no backend of its own. Per the build contract, the
 * only module that knows where data comes from is `src/react-app/dataSource.ts`,
 * and it ships in `mock` mode — the whole interface runs with no network call.
 *
 * The live source is the Apps Script web app in `backend/Code.gs`, which serves
 * the exact JSON shape declared in `src/react-app/domain.ts`. To point at it,
 * set VITE_MODE=live and VITE_ENDPOINT=<your /exec URL> and rebuild. Identity,
 * visibility and writes are all enforced there, where they belong.
 *
 * The single route below exists so the deployment has a health check.
 */

import { app } from "flingit";

app.get("/api/health", c =>
  c.json({
    ok: true,
    app: "WA Academic Software Requests",
    dataSource: "src/react-app/dataSource.ts",
    note: "UI runs in mock mode; the live source is the Apps Script web app in backend/Code.gs.",
  }),
);
