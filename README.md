# Civico7 · Pizzeria Management Software

[![CI](https://github.com/akii575/PizzeriaManagementSoftware/actions/workflows/ci.yml/badge.svg)](https://github.com/akii575/PizzeriaManagementSoftware/actions/workflows/ci.yml)

A web app I use every day to run my pizzeria. It takes orders for dine-in tables, the counter, takeaway and delivery. It prints tickets automatically on the kitchen and front-of-house network printers, and it keeps track of oven load, deliveries and drinks stock. It works on phones, tablets and PCs.

![The app on PC, tablet and phone](docs/screenshots/showcase.png)

**▶ Live demo: [pizzeria-management-demo.vercel.app](https://pizzeria-management-demo.vercel.app)**: pick a role (owner, floor staff or rider) and try it. It runs entirely in your browser on made-up data, with simulated printing (see [demo/](demo/README.md)).

> Published as a portfolio project. **All rights reserved**: see [LICENSE](LICENSE).
> The user interface is in Italian. Screenshots use test data only, with no real customer data.

## Demo in 20 seconds

A new table order, sent to the (simulated) kitchen printer, then a delivery marked as out for delivery:

![Walkthrough: new table order, automatic printing and deliveries](docs/demo.gif)

## Features

- **Orders in a few taps**
  - Choose dine-in, counter, takeaway or delivery, then pick the table and guests from big buttons.
  - Products sit in a grid by category, with search.
  - Each line can have extras, removed ingredients and notes, and one extra can be applied to several identical pizzas at once.
- **Automatic kitchen and front-of-house printing**
  - Tickets go to Epson ESC/POS network printers through a Windows agent. The agent reads a Firestore queue with leases and retries.
  - When an order is edited, the kitchen gets only the **changes** (added, removed or modified items) plus the updated order total. Front of house gets only the **additions**.
- **Oven load by time slot** (18–19 … 22–23)
  - Counts pizzas, stuffed pizzas, *panuozzi* and chickens from every kind of order.
  - Warns when a slot nears its limit. The warning is a reminder only and never blocks an order.
- **Deliveries**
  - Delivery list sorted by time, with three states: to deliver, out for delivery, delivered.
  - A scrollable summary for the rider.
- **Drinks stock**
  - Stock in, stock out and corrections, counted by the piece or by the crate.
  - Every sale decrements stock in the same Firestore transaction as the order.
  - A drink becomes "sold out" automatically at zero, and colored thresholds show stock levels.
- **Menu managed from an admin panel**
  - Categories, products, prices and extras can be edited without touching code.
  - A version counter invalidates caches.
- **History and takings** per business day, with discounts and partner orders (admin only).
- **Resilient on a weak network**: PWA with a service worker, order drafts saved locally, and an online/offline banner.

## Roles and security

| Role | Access |
| --- | --- |
| Admin | Everything, including history and takings |
| Floor staff | Orders, tables, menu and stock, without history or money totals |
| Rider | Deliveries only, with their total |

- **Login**: Firebase Auth with a server-verified **session cookie**. Protected pages are served only after a role check.
- **Permission checks**: every endpoint enforces its own permissions, because the Admin SDK bypasses Firestore rules. Write requests require a same-origin check.
- **Content Security Policy**: strict, with no inline scripts and no external CDNs. Untrusted data is never inserted with `innerHTML`.

## Screenshots

| | Phone | Tablet | PC |
| --- | --- | --- | --- |
| Home | <img src="docs/screenshots/phone-home.png" width="160"> | <img src="docs/screenshots/tablet-home.png" width="260"> | <img src="docs/screenshots/pc-home.png" width="300"> |
| New order | <img src="docs/screenshots/phone-new-order.png" width="160"> | <img src="docs/screenshots/tablet-new-order.png" width="260"> | <img src="docs/screenshots/pc-new-order.png" width="300"> |
| Tables | <img src="docs/screenshots/phone-tables.png" width="160"> | <img src="docs/screenshots/tablet-tables.png" width="260"> | <img src="docs/screenshots/pc-tables.png" width="300"> |
| Deliveries | <img src="docs/screenshots/phone-deliveries.png" width="160"> | <img src="docs/screenshots/tablet-deliveries.png" width="260"> | <img src="docs/screenshots/pc-deliveries.png" width="300"> |
| Drinks stock | <img src="docs/screenshots/phone-stock.png" width="160"> | <img src="docs/screenshots/tablet-stock.png" width="260"> | <img src="docs/screenshots/pc-stock.png" width="300"> |
| All orders | <img src="docs/screenshots/phone-all-orders.png" width="160"> | <img src="docs/screenshots/tablet-all-orders.png" width="260"> | <img src="docs/screenshots/pc-all-orders.png" width="300"> |

## Tech stack

- **Backend**: Node.js 22 on Vercel, with a single serverless function routing to shared handlers. Data lives in Firebase Auth and Cloud Firestore, using transactions.
- **Frontend**: plain HTML, CSS and JavaScript with no framework. It is a PWA with a service worker; assets are versioned and minified with esbuild at build time.
- **Printing**: a Node.js agent on Windows sends ESC/POS commands over TCP port 9100. A supervisor process restarts it, and a script installs it as a startup task.
- **Quality**: 548 automated tests with `node:test`, plus ESLint and a syntax check of every file.
- **Legacy**: the first version was built with Spring Boot, Java and SQLite. It remains in the repository as project history and for menu compatibility tests.

## Architecture

```
Phone / Tablet / PC  ──HTTPS──▶  Vercel (api/router.js → lib/handlers/*)
                                      │
                                      ▼
                               Firebase Auth + Firestore
                                      ▲
                                      │ print queue (leases)
Pizzeria PC: print agent ─────────────┘──TCP 9100──▶ Kitchen / Front printers
```

## Project layout

```
api/                       single Vercel function
lib/handlers/              endpoints (orders, menu, deliveries, stock, printing, auth, ...)
lib/                       shared logic: orders, totals, order changes, oven load, stock
scripts/                   build, print agent, admin scripts
src/main/resources/static  user interface (HTML/CSS/JS)
tests-node/                automated tests
src/main/java              legacy Spring Boot version
demo/                      browser-only live demo (in-memory Firestore, simulated printer)
```

## Size

- About 21,000 lines of UI code, 6,000 lines of backend and scripts, and 16,000 lines of tests
- 12 pages, 17 endpoints, 548 tests

---

© 2026 akii575 · All rights reserved. The source code is published for viewing only.
