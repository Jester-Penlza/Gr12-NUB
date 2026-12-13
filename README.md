# UNIVUE — NU Baliwag Uniform View

UNIVUE is a student-facing uniform kiosk and a separate staff workspace for NU Baliwag. It keeps the existing Bulldogs Exchange visual identity, NU shield, and product photographs while adding a real Supabase database, live size-level inventory, cart and checkout, order records, payment confirmation, receipts, and staff-assistance notifications.

## What is included

- `firmware/esp32/cutte_kiosk_bridge/data/` — the responsive student kiosk and staff dashboard used by the Raspberry Pi browser and GitHub Pages.
- `supabase/migrations/` — versioned PostgreSQL schema, functions, RLS policies, realtime tables, and initial data.
- `simulator/` — local web server and optional hardware-indicator endpoint for development on a computer or Raspberry Pi.
- `tests/` — inventory, HTTP, build, and frontend contract checks.
- `firmware/arduino/` and `firmware/esp32/` — the earlier two-controller prototype, kept as a hardware reference. The current recommended build uses one Raspberry Pi.

## Complete project handoff

Before transferring UNIVUE to another AI account or developer, read [`handoff/UNIVUE_COMPLETE_AI_HANDOFF.md`](handoff/UNIVUE_COMPLETE_AI_HANDOFF.md). A formatted Word copy is provided at [`handoff/UNIVUE_COMPLETE_AI_HANDOFF.docx`](handoff/UNIVUE_COMPLETE_AI_HANDOFF.docx), and [`handoff/UNIVUE_NEW_AI_START_PROMPT.txt`](handoff/UNIVUE_NEW_AI_START_PROMPT.txt) is a ready-to-paste takeover prompt. The handoff deliberately excludes passwords, payment secrets, service-role keys, and access tokens.

## Current architecture

```text
Student touchscreen kiosk ─┐
                           ├─ Supabase database and realtime ─ Staff dashboard
Physical help button ─ Pi ─┘                 │
                 └─ GPIO stock LEDs          └─ PayMongo test QR payment
```

The Raspberry Pi runs Chromium in kiosk mode and can run the local Node server. The browser reads the Supabase inventory and creates orders through restricted database functions. Staff sign in with Supabase Auth. Row Level Security prevents student browsers from changing stock, confirming payments, or reading staff-only records.

Every product has XS, S, M, L, XL, and XXL quantities. The database enforces a maximum of 30 units. The thresholds are:

- Available: 4–30
- Low stock: 1–3
- Out of stock: 0

The first migration seeds all 36 product-and-size combinations at 10 units.

## Run and verify locally

Install Node.js 20 or newer, then run:

```powershell
npm.cmd test
npm.cmd run preview:pages
```

Open `http://127.0.0.1:4173/` for the student kiosk and `http://127.0.0.1:4173/staff.html` for staff.

For the offline local kiosk/controller simulation, run:

```powershell
npm.cmd start
```

Open `http://127.0.0.1:8080/`. Localhost uses the live Supabase database by default and keeps the local hardware bridge available at port 8787. To demonstrate without Supabase, open `http://127.0.0.1:8080/?simulator=1` for the in-memory fallback. The prototype simulator administrator PIN is `2468`. The separate `/staff.html` dashboard requires the working Supabase project because staff authentication, realtime assistance, orders, and payments are database-backed.

To download the public Supabase catalog, inventory, and kiosk rows into ignored local JSON and CSV files, run:

```powershell
npm.cmd run export:supabase-public
```

The files are saved under `output/supabase/`. This command intentionally uses only the browser-safe publishable key and cannot export protected staff profiles, orders, payments, receipts, or assistance history.

The website uses the public values in `supabase-config.js`. A Supabase publishable key is intentionally safe for browser use; never place a secret or service-role key in this repository or in the browser.

## Create the first staff account

1. In Supabase Authentication, create a user with the staff member's real school email and a temporary password.
2. Run the promotion query in [`supabase/README.md`](supabase/README.md), replacing the example email.
3. Sign in at `/staff.html`.

Only users with an active row in `public.staff_profiles` can read orders, handle assistance requests, confirm payments, issue receipts, or update inventory.

In **Recent orders**, staff can use the × button on a cancelled or completed order, or **Clear closed history**, to remove closed demonstration transactions from the active workspace. This archives the order instead of deleting it: payment, receipt, and audit records remain in Supabase, and active orders cannot be archived.

## Checkout and payment behavior

Placing an order rechecks and reserves stock in one database transaction. Cash remains `PENDING` until staff confirms it. Choosing the PayMongo simulation creates a QR Ph Payment Intent and displays PayMongo's actual short-lived test QR image inside UNIVUE for the exact order total. A signed `payment.paid` webhook confirms the database payment and creates the receipt automatically. The older `checkout_session.payment.paid` handler remains for already-created test sessions. UNIVUE never collects a card number, CVV, wallet PIN, or OTP.

After an order is submitted, the student can optionally select **Print receipt**. UNIVUE opens an 80 mm order receipt and the browser print dialog, where the connected `Xprinter XP-80` can be selected. Cancelling printing does not cancel the order. Because payment may still be pending, this customer copy is clearly marked as an order receipt and not proof of payment; the staff workflow creates the official receipt after confirmed payment.

The PayMongo integration is currently configured with test credentials. Secrets are encrypted in Supabase Vault and are read only by the deployed Edge Functions. No PayMongo secret is stored in GitHub, browser code, or the Raspberry Pi frontend. Move to live mode only after a complete test checkout and webhook demonstration has passed and the school has approved the merchant account.

## Assistance button and Raspberry Pi

The on-screen **Need help?** button creates a realtime assistance request. The service in `hardware/pi/` sends the same request directly to Supabase when the physical GPIO button is pressed, so this function works whether the kiosk opens the deployed website or a local copy. The Pi buzzer chirps at the kiosk, while the staff dashboard shows a realtime toast, vibration on supported devices, and an optional two-tone speaker alert. Staff can acknowledge and resolve the request in `/staff.html`; the student kiosk displays the updated status.

The current thermal-printer trigger runs after staff confirms a cash payment. It prints through the Pi's loopback hardware service when the staff page is running on that same Pi. For a staff computer and printer-connected kiosk in different locations, use a device-authenticated Supabase print queue rather than exposing the Pi's local hardware port.

GPIO on the Raspberry Pi is 3.3 V only. Use the correct resistor, driver, and power arrangement for LEDs, speakers, buzzers, and printers. Hardware behavior must be validated on the actual device before claiming the physical prototype is complete.

## GitHub Pages

Every push to `main` runs the test suite, builds the static frontend, and publishes it with GitHub Actions. The public URL is:

<https://jester-penlza.github.io/Gr12-NUB/>

The public kiosk and staff page both use the live Supabase database. Staff-only operations still require an authorized Supabase account.
