# Live demo

A browser-only version of the app with made-up data, published on Vercel.

- The real pages and the real API handlers (`api/router.js`, `lib/handlers/*`) run **inside the browser**.
- Firebase is replaced by an in-memory Firestore (`shims/firestore.js`) saved in `localStorage`, so every visitor gets their own private copy of the data.
- The visitor picks a role (owner, floor staff, rider) instead of signing in; the role becomes the session claims checked by the handlers.
- A simulated print agent "prints" queued tickets after a moment and keeps the printer status online.
- Data is generated fresh each day (`seed.js`) and can be reset from the demo bar.

Build it locally with `npm run build:demo` and serve `demo/site` with any static server.
