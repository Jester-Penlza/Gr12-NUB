# UNIVUE Complete System and Study Handout

**Project:** UNIVUE — NU Baliwag Uniform View

**Store identity:** NU Baliwag · Bulldogs Exchange

**Document purpose:** Complete study reviewer, system explanation, operating guide, technical handoff, and new-Codex-account continuation reference

**Last verified from the repository:** 11 December 2026, Asia/Manila

> This is the first file a new Codex account, developer, group member, adviser, or panel reviewer should read. It describes the current system, the older prototype, the research purpose, completed features, limitations, setup, deployment, database, hardware, testing, troubleshooting, and safe next steps.

## Contents

1. [Five-minute reviewer](#1-five-minute-reviewer)
2. [Study and research explanation](#2-study-and-research-explanation)
3. [What changed from the original prototype](#3-what-changed-from-the-original-prototype)
4. [Current system architecture](#4-current-system-architecture)
5. [Student kiosk workflow](#5-student-kiosk-workflow)
6. [Staff workspace workflow](#6-staff-workspace-workflow)
7. [Inventory rules and products](#7-inventory-rules-and-products)
8. [Database and security](#8-database-and-security)
9. [Orders, payments, and receipts](#9-orders-payments-and-receipts)
10. [Assistance button and notifications](#10-assistance-button-and-notifications)
11. [Raspberry Pi and physical hardware](#11-raspberry-pi-and-physical-hardware)
12. [Frontend, backend, and code map](#12-frontend-backend-and-code-map)
13. [Local setup and operation](#13-local-setup-and-operation)
14. [GitHub deployment](#14-github-deployment)
15. [Supabase setup, backup, and recovery](#15-supabase-setup-backup-and-recovery)
16. [Testing and acceptance](#16-testing-and-acceptance)
17. [Implemented, simulated, and unfinished](#17-implemented-simulated-and-unfinished)
18. [Troubleshooting](#18-troubleshooting)
19. [Presentation script and possible questions](#19-presentation-script-and-possible-questions)
20. [Transfer to another Codex account](#20-transfer-to-another-codex-account)
21. [Security and privacy rules](#21-security-and-privacy-rules)
22. [Recommended next work](#22-recommended-next-work)
23. [Source-of-truth checklist](#23-source-of-truth-checklist)

---

## 1. Five-minute reviewer

### What is UNIVUE?

UNIVUE means **Uniform View**. It is an interactive kiosk and staff-management system for NU Baliwag's Bulldogs Exchange. Its main purpose is to let a student check the current quantity of a specific uniform or merchandise item by size before asking staff or going through checkout.

UNIVUE is no longer only a stock checker. The current system includes:

- A student-facing product and stock interface.
- Six products and six sizes, or 36 inventory combinations.
- A cart and checkout process.
- Atomic stock reservation when an order is placed.
- Cash and PayMongo QR Ph test-payment workflows.
- A protected staff workspace.
- Realtime assistance notifications.
- Order, payment, fulfillment, and receipt records.
- Staff inventory updates with a maximum of 30 units per size.
- Raspberry Pi integration for a physical help button, buzzer, three stock LEDs, and an optional thermal printer.
- A local simulator and a public GitHub Pages deployment.

### What problem does it address?

Students may not know whether their required uniform and size are available until they personally ask the merchandise staff. This can cause unnecessary waiting, repeated inquiries, and uncertainty. Staff also need one view for assistance calls, stock, orders, and payments.

UNIVUE gives students self-service stock visibility while keeping inventory changes and operational actions under staff control.

### How does it work?

1. The student selects a product and size.
2. The browser reads the live quantity from Supabase.
3. The system classifies it as Available, Low Stock, or Out of Stock.
4. The student may add an available item to the cart.
5. Checkout creates an order and reserves stock in one database transaction.
6. Staff receive the order in their protected workspace.
7. Staff confirm cash payment or wait for a signed PayMongo test webhook.
8. Staff prepare, mark ready, and complete the order.
9. The kiosk's physical button can create a realtime assistance call and sound a local buzzer.
10. When the kiosk is running locally on the Raspberry Pi, the selected stock result can control one physical status LED.

### What technologies are used?

| Layer | Technology | Main role |
| --- | --- | --- |
| Student and staff frontend | HTML, CSS, JavaScript | Screens, navigation, cart, checkout, accessibility, live updates |
| Public hosting | GitHub Pages and GitHub Actions | Hosts the static website and deploys tested builds |
| Database and backend | Supabase PostgreSQL | Catalog, inventory, orders, payments, receipts, assistance, logs |
| Authentication | Supabase Auth | Staff email/password sign-in |
| Authorization | Row Level Security and restricted RPC functions | Separates public kiosk actions from staff actions |
| Realtime | Supabase Realtime | Sends assistance, order, payment, and inventory changes to staff |
| QR payment simulation | PayMongo test mode through Supabase Edge Functions | Creates exact-amount QR Ph test images and verifies webhooks |
| Kiosk computer | Raspberry Pi with Chromium | Runs the display and local hardware service |
| Physical interface | GPIO button, buzzer, green/yellow/red LEDs | Assistance confirmation and selected stock indication |
| Receipt device | Optional USB ESC/POS printer | Prints locally confirmed cash receipts |

### Core stock rules

- Maximum quantity for every product and size: **30**.
- Available: **4–30**.
- Low Stock: **1–3**.
- Out of Stock: **0**.
- Checking stock is read-only.
- Adding an item to the cart does not reserve stock.
- Placing the order performs the final check and reserves stock.
- Cancelling an unpaid order returns its reserved quantity.

### One-sentence defense answer

> UNIVUE is an NU Baliwag uniform kiosk that combines live size-level stock checking, student ordering, protected staff operations, realtime assistance, test QR payment, and Raspberry Pi hardware feedback in one prototype.

---

## 2. Study and research explanation

### 2.1 Working project identity

- **System name:** UNIVUE — NU Baliwag Uniform View.
- **Institution and store identity:** NU Baliwag · Bulldogs Exchange.
- **Original prototype title in the repository:** *Development of an Arduino Based Interactive Kiosk for School Uniform Stock Availability*.
- **Important:** The exact formal research title must remain the title approved in the group's manuscript. Do not silently replace the approved paper title just because the software has expanded.

### 2.2 Background of the study

Uniform stock is normally confirmed by asking staff or physically checking the merchandise area. This process depends heavily on staff availability and may require repeated inquiries. A self-service kiosk can present organized product information and current size-level quantities while leaving stock maintenance to authorized personnel.

The study explores how a touchscreen web interface, a secured database, and simple physical indicators can improve access to uniform-stock information and support staff operations. The system demonstrates both software integration and human-computer interaction in a school setting.

### 2.3 General objective

To design and develop an interactive NU Baliwag kiosk that provides reliable size-level uniform stock information and supports ordering, staff assistance, inventory management, and controlled hardware feedback.

### 2.4 Specific objectives

The project aims to:

1. Display the current quantity and status of each product and size.
2. Enforce a consistent stock classification and a maximum of 30 units.
3. Let students browse products, add available items to a cart, and submit an order.
4. Reserve stock safely only when an order is placed.
5. Provide a protected staff workspace for assistance, orders, payment confirmation, fulfillment, and inventory updates.
6. Notify staff when a student presses the on-screen or physical assistance button.
7. Use physical LEDs to represent the selected stock status.
8. Demonstrate a PayMongo QR Ph payment flow without collecting real money.
9. Support an optional local thermal receipt printer.
10. Evaluate the software and hardware using repeatable functional and acceptance tests.

### 2.5 Conceptual framework: Input–Process–Output

| Input | Process | Output |
| --- | --- | --- |
| Product catalog, sizes, prices, stock counts, customer details, staff accounts, assistance input, payment selection, hardware components | Validate selections, read inventory, classify stock, manage cart, reserve quantities, create orders, authenticate staff, publish realtime events, confirm payments, update inventory, drive GPIO, record results | Live stock result, cart and order reference, staff queue, payment state, receipt, updated inventory, assistance notification, LED indication, test records |

### 2.6 Development approach

The repository follows an iterative prototype approach:

1. Define fixed product, size, and stock rules.
2. Build a reference inventory model and local simulator.
3. Build and refine the student interface.
4. Add the cart and checkout workflow.
5. Design the Supabase schema, policies, and transactional functions.
6. Build the authenticated staff workspace.
7. Add realtime assistance and inventory synchronization.
8. Add PayMongo test QR Edge Functions and signed webhook verification.
9. Add the Raspberry Pi local hardware service.
10. Add automated contract tests and physical acceptance-test procedures.
11. Deploy the tested static frontend through GitHub Pages.

### 2.7 Scope

The present prototype covers:

- The six approved merchandise products listed in this handout.
- Sizes XS, S, M, L, XL, and XXL.
- A 0–30 quantity range per product and size.
- Public stock reads and student order creation.
- Staff authentication and authorized operations.
- Cash and PayMongo test QR payment records.
- Realtime assistance and staff alerts.
- One configured kiosk code, `UNIVUE-01`.
- Raspberry Pi button, buzzer, LED, and local printer integration.
- GitHub Pages, localhost, and offline simulator demonstrations.

### 2.8 Delimitations and limitations

The current project does not claim:

- Official integration with the school's production inventory or accounting system.
- Automatic counting of physical garments.
- Barcode, RFID, camera, load-cell, or weight-sensor stock detection.
- Real-money PayMongo production operation.
- Refund processing.
- Guaranteed remote printing from a staff computer to the kiosk.
- Production privacy, retention, reconciliation, and support procedures.
- Completed physical acceptance tests unless the group records actual results on the exact hardware.

### 2.9 Significance of the study

- **Students:** They can check sizes, quantities, and order details with less uncertainty.
- **Bulldogs Exchange staff:** They receive organized assistance requests, orders, payments, and stock controls in one workspace.
- **School administrators:** The prototype demonstrates a possible digital service channel while keeping staff operations protected.
- **Researchers and future developers:** The repository provides a tested reference for web, database, realtime, payment-simulation, and GPIO integration.

### 2.10 Suggested evaluation criteria

Use actual observations and recorded test results. Do not invent survey responses or claim tests that were not performed.

- Functional suitability: correct stock, cart, order, payment, assistance, and inventory behavior.
- Usability: readable touchscreen controls, clear navigation, understandable status, and visible feedback.
- Reliability: no invented stock on errors, transactional reservation, safe cancellation, and persistent database state.
- Performance: acceptable page loading, database response, and realtime-notification delay.
- Security and integrity: staff authorization, Row Level Security, server-side secrets, and signed webhook checks.
- Hardware accuracy: correct LED, one event per button press, safe GPIO wiring, buzzer feedback, and receipt output.
- Accessibility: keyboard access, focus indicators, readable labels, status text in addition to color, and live regions.

### 2.11 Evidence rule for the research paper

The source code proves intended software behavior, while automated tests prove specific software contracts. Neither one proves that a physical circuit, participant evaluation, or real-world deployment succeeded. Record the date, version, tester, observed result, pass/fail status, and corrective action for every physical and user test.

---

## 3. What changed from the original prototype

Two architectures exist in the repository.

### Original CUTTE prototype — historical reference

- ESP32 served the web page.
- Arduino Uno owned the 6×6 stock array.
- EEPROM stored 36 quantities.
- ESP32 and Arduino communicated through a serial line protocol.
- A prototype PIN protected quantity updates.
- The project was stock-only, without a cloud database, cart, payment, or real staff account.

The older brief, Arduino firmware, ESP32 firmware, wiring guide, and Word manuals preserve this design for historical and hardware reference.

### Current UNIVUE system — active architecture

- GitHub Pages serves the student and staff frontend.
- Supabase is the persistent source of truth.
- Supabase Auth and Row Level Security protect staff actions.
- The current system includes cart, checkout, orders, stock reservation, payments, receipts, assistance, and staff workflows.
- Raspberry Pi is the recommended kiosk computer and hardware controller.
- Arduino and ESP32 are optional legacy references, not required for the main current build.

### Source-of-truth decision

For current behavior, use this file, [README.md](../README.md), the frontend source, Supabase migrations, Raspberry Pi service, and tests. Do not use [CUTTE_Kiosk_Master_Builder_Brief.md](../CUTTE_Kiosk_Master_Builder_Brief.md) as the current cloud-system specification.

The current web source still lives in the legacy-named `firmware/esp32/cutte_kiosk_bridge/data` directory. This folder name does **not** mean the deployed website runs on an ESP32.

---

## 4. Current system architecture

```mermaid
flowchart LR
    Student[Student touchscreen browser] -->|HTTPS| Pages[GitHub Pages frontend]
    Pages -->|Public reads and restricted RPCs| DB[(Supabase PostgreSQL)]
    Staff[Authenticated staff browser] -->|Auth, RPCs, Realtime| DB
    DB -->|Realtime changes| Staff
    Pages -->|Checkout request| Edge[Supabase Edge Functions]
    Edge -->|Test API| PayMongo[PayMongo test QR Ph]
    PayMongo -->|Signed webhook| Edge
    Pi[Raspberry Pi local service] -->|Restricted assistance RPC| DB
    Button[Physical help button] --> Pi
    Pi --> Buzzer[Buzzer]
    LocalPage[Locally hosted kiosk page] -->|127.0.0.1:8787| Pi
    Pi --> LEDs[Green / yellow / red LEDs]
    Pi --> Printer[Optional USB thermal printer]
```

### Responsibilities

| Component | Responsibility |
| --- | --- |
| GitHub Pages | Delivers static HTML, CSS, JavaScript, images, and staff page |
| Student browser | Product browsing, stock checks, cart, checkout, assistance, status display |
| Staff browser | Sign-in, assistance, order processing, payment confirmation, inventory updates |
| Supabase | Persistent records, authorization, transactions, Realtime, Vault, Edge Functions |
| PayMongo test environment | Produces short-lived test QR Ph payment data and test events |
| Raspberry Pi | Runs Chromium and local GPIO/printer service |
| Local Node server | Development server, simulator, and local hardware endpoint proxy |
| Arduino/ESP32 files | Preserve the earlier two-controller prototype and its contracts |

### Online versus local operation

| Mode | Frontend | Data | Physical button | LEDs/printer |
| --- | --- | --- | --- | --- |
| Public deployment | GitHub Pages | Live Supabase | Yes, if Pi service has internet and its key | No direct browser control because an HTTPS page cannot safely control an unsecured loopback bridge |
| Local live mode | `npm start` on Pi/PC | Live Supabase | Yes | Yes, when browser and hardware service are on the same Pi |
| Simulator mode | `?simulator=1` | In-memory local inventory | Simulated endpoint | Indicator command is simulated/logged |

---

## 5. Student kiosk workflow

### Normal stock and order journey

1. Open the kiosk home page.
2. Browse all six products or start the guided availability check.
3. Choose Formal Uniform, School T-Shirt, or PE Uniform.
4. Formal Uniform asks for Male or Female and filters the garment choices.
5. T-Shirt and PE Uniform are unisex and skip gender selection.
6. Open a product and view all six size quantities.
7. Choose a size and confirm the stock check.
8. The app reads the live quantity and shows the item, size, quantity, and text status.
9. The app speaks the result when browser speech is available.
10. Add an available item to the cart.
11. Continue shopping, change quantities, remove lines, or open the cart.
12. Start checkout and enter the required customer and fulfillment details.
13. Choose cash or the PayMongo test QR option.
14. Submit the order.
15. Supabase rechecks and reserves stock in a transaction.
16. The student receives an order reference and, for GCASH test mode, a short-lived QR image.

### Speech behavior

The app calls `speechSynthesis.cancel()` whenever the screen changes. Therefore, after the stock result is spoken, selecting another product, adding to cart, opening the cart, checking another item, or entering checkout stops the current speech immediately.

### Show/hide stock quantity

The student can toggle numeric stock visibility. Hiding the quantity is a presentation preference only; it does not change database stock or staff access.

### Data collected at checkout

- Full name.
- Student or employee ID.
- College or department.
- Contact number.
- Pickup or campus-delivery choice.
- Optional office notes.
- Cash or GCASH test payment selection.

UNIVUE never asks for a card number, CVV, wallet PIN, OTP, or banking password.

---

## 6. Staff workspace workflow

The separate `staff.html` page requires a Supabase Auth email/password and an active `public.staff_profiles` record.

### Staff areas

- Dashboard summary and database status.
- Assistance queue.
- Recent orders.
- Payment confirmation and fulfillment controls.
- Inventory manager.
- Sound enable/mute control.
- Student-kiosk link and logout.

### Assistance handling

1. A new request appears through Realtime.
2. The page shows a toast and may vibrate the device.
3. After staff enables sound, a two-tone browser alert plays.
4. Staff selects **Acknowledge**.
5. The student sees that staff is on the way.
6. Staff selects **Mark resolved** after helping.

### Order handling

1. Review the order reference, customer, items, fulfillment, method, total, and date.
2. For cash, select **Confirm payment** after receiving the payment.
3. For GCASH test mode, wait for PayMongo webhook verification.
4. Progress a paid order through `PAID`, `PREPARING`, `READY`, and `COMPLETED`.
5. Use the × control to:
   - Cancel and archive an unpaid `AWAITING_PAYMENT` order, returning its reserved stock; or
   - Archive a `CANCELLED` or `COMPLETED` order.
6. Use **Clear closed history** to archive all visible cancelled and completed orders.

Archiving removes a record from Recent Orders but retains the database audit trail. Paid active orders must be completed before they can be archived.

### Inventory update

1. Select a product and size.
2. Enter the physically verified replacement quantity from 0 to 30.
3. Save the live quantity.
4. The database records the staff user and timestamp.
5. Student kiosks receive the updated inventory through Realtime or the next read.

---

## 7. Inventory rules and products

### Products

| Code | Display name | Category | Gender | Seed price |
| --- | --- | --- | --- | ---: |
| `MALE_POLO` | Male Polo | Formal | Male | ₱450 |
| `FEMALE_BLOUSE` | Female Blouse | Formal | Female | ₱450 |
| `MALE_PANTS` | Male Pants | Formal | Male | ₱500 |
| `FEMALE_SKIRT` | Female Skirt | Formal | Female | ₱480 |
| `T_SHIRT` | School T-Shirt (Unisex) | T-Shirt | None | ₱250 |
| `PE_UNIFORM` | PE Uniform (Unisex) | PE Uniform | None | ₱550 |

### Sizes

`XS`, `S`, `M`, `L`, `XL`, `XXL`

Six products multiplied by six sizes produces exactly **36 inventory rows**. The first migration seeds all 36 at 10 units, but live quantities may differ after updates and orders.

### Classification

```text
quantity = 0      -> OUT_OF_STOCK -> red physical LED
quantity = 1..3   -> LOW_STOCK    -> yellow physical LED
quantity = 4..30  -> AVAILABLE    -> green physical LED
```

### Integrity rules

- Quantity must be a whole number.
- Quantity cannot be negative or greater than 30.
- Public stock checks cannot change stock.
- Cart changes remain in the browser until checkout.
- The database, not the browser, performs final reservation.
- Staff inventory saves replace the verified quantity rather than adding an unknown adjustment.
- The UI must show status words; color alone is not sufficient.

---

## 8. Database and security

Supabase PostgreSQL is the current source of truth. The schema is reconstructed by the ordered files in `supabase/migrations`.

### Public tables

| Table | Purpose |
| --- | --- |
| `products` | Product code, name, category, gender, price, image, active state |
| `kiosks` | Kiosk identity and location |
| `staff_profiles` | Authorized Supabase users and STAFF/ADMIN role |
| `inventory` | One 0–30 quantity for every product and size |
| `orders` | Customer, fulfillment, totals, payment method, operational status |
| `order_items` | Product, size, quantity, price, and line total |
| `payments` | Method, amount, state, provider data, confirmation |
| `receipts` | Receipt number and print timestamp |
| `assistance_requests` | Kiosk context, status, access token, staff handler |
| `inquiry_logs` | Stock-check result and response timing |

### Important RPC functions

| Function | Who calls it | Purpose |
| --- | --- | --- |
| `inventory_overview` | Public kiosk | Reads all six sizes for one product |
| `check_inventory` | Public kiosk | Reads one exact product and size |
| `record_inquiry` | Public kiosk | Records a bounded stock inquiry |
| `place_order` | Public kiosk | Validates cart, reserves stock, creates order and payment |
| `request_assistance` | Kiosk browser or Pi | Creates an assistance request and private access token |
| `assistance_status` | Request owner | Reads the request using its ID and token |
| `staff_confirm_payment` | Authorized staff | Confirms cash, marks paid, creates receipt |
| `staff_set_order_status` | Authorized staff | Enforces valid fulfillment and cancellation transitions |
| `staff_archive_order` | Authorized staff | Archives one permitted order |
| `staff_archive_closed_orders` | Authorized staff | Archives closed orders in bulk |
| `get_payment_server_secrets` | Service role only | Reads payment secrets for Edge Functions |
| `attach_paymongo_qr` | Service role only | Stores PayMongo QR metadata |
| `confirm_paymongo_payment` | Service role only | Confirms a signed payment and creates a receipt |

### Security model

- Row Level Security is enabled on all ten public tables.
- Browser code contains only a publishable Supabase key.
- Public writes occur through narrowly scoped `SECURITY DEFINER` functions.
- Staff actions require Auth and an active staff profile.
- Payment secrets remain server-side in Supabase Vault.
- PayMongo confirmation requires a verified signed webhook.
- The static website is public, so security must remain in database policies and server-side functions, not hidden frontend buttons.

### Realtime tables

The migration publishes `assistance_requests`, `orders`, `payments`, and `inventory` through Supabase Realtime.

---

## 9. Orders, payments, and receipts

### Order state flow

```text
AWAITING_PAYMENT -> PAID -> PREPARING -> READY -> COMPLETED
        |
        +-> CANCELLED  (only while unpaid)
```

### Cash flow

1. `place_order` reserves inventory and creates a pending cash payment.
2. Staff receives cash and selects **Confirm payment**.
3. `staff_confirm_payment` confirms the payment, marks the order paid, and creates the receipt in one transaction.
4. The local staff page asks the Raspberry Pi printer bridge to print when configured.
5. Staff finishes the fulfillment states.

### PayMongo QR Ph test flow

1. The browser places the order and receives a limited order access token.
2. The `create-paymongo-checkout` Edge Function validates the order.
3. It creates a **test** Payment Intent and QR Ph method for the exact total.
4. The returned short-lived test QR image is stored and shown inside UNIVUE.
5. PayMongo sends an event to the webhook.
6. The webhook verifies the raw-body HMAC signature.
7. A service-role RPC confirms the payment, marks the order paid, and creates the receipt.

### Payment safety

- Test mode only is the supported classroom demonstration mode.
- Do not use a live key for a presentation.
- Never place a PayMongo secret in JavaScript, GitHub, Raspberry Pi frontend files, or this handout.
- Live payment requires school approval, merchant approval, a refund design, production webhook testing, and a responsible reconciliation owner.

---

## 10. Assistance button and notifications

### On-screen button

The student selects **Need help?**. The browser calls `request_assistance`, stores the request ID/access token, and polls or receives status updates. Staff acknowledge and resolve the request.

### Physical button

The Raspberry Pi service uses a pull-up input. Pressing the button connects the pin to ground. Software debounce ensures one press creates one request. The Pi chirps the buzzer locally, then calls the same restricted Supabase function.

### Staff notification

- Realtime queue card.
- On-screen toast.
- Vibration on supported devices.
- Optional two-tone browser alert.

Browser autoplay policies require staff to select **Enable alert sound** after signing in. A visible request with no sound usually means alert sound has not been enabled or the device is muted.

---

## 11. Raspberry Pi and physical hardware

### Recommended role

The Raspberry Pi is the kiosk computer and current hardware controller. It can:

- Run Chromium in kiosk mode on the touchscreen.
- Open the public deployment or a local frontend.
- Run the Node local server.
- Run the Python hardware service.
- Read the assistance button.
- Drive stock LEDs and the buzzer through safe circuits.
- Communicate with a supported USB thermal printer.

The current main system does not require an ESP32 or Arduino. Those boards may still be used for a separate legacy demonstration.

### GPIO defaults

| Device | BCM pin | Connection/behavior |
| --- | ---: | --- |
| Assistance button | 17 | Button between BCM 17 and GND; internal pull-up |
| Available LED | 22 | Green; 4–30 units |
| Low-stock LED | 27 | Yellow; 1–3 units |
| Out-of-stock LED | 24 | Red; 0 units |
| Active buzzer | 23 | Short confirmation chirp through suitable driver |

Raspberry Pi GPIO is 3.3 V only. Use LED current-limiting resistors and a proper transistor/driver for loads that exceed GPIO current. Never connect a raw speaker or thermal printer directly to GPIO.

### Hardware service

- File: `hardware/pi/univue_hardware_service.py`.
- Default address: `http://127.0.0.1:8787`.
- It intentionally binds to loopback only.
- Python dependencies: `gpiozero` and `python-escpos`.
- It can run with dummy outputs when GPIO/printer hardware is unavailable.

### Device notes from the latest setup session

- Known hostname: `raspberrypiwheel`.
- Known Linux user: `sulong`.
- SSH and xrdp were enabled during setup.
- Codex CLI was installed and authenticated on the Pi during setup.
- The Pi's IP address changed during network tests. Treat all previous numeric addresses as temporary.
- Prefer router DHCP and discover the current address with `hostname -I`, the router client list, or `raspberrypiwheel.local` when mDNS works.
- Never write the Pi password into this repository. A new Codex account should authenticate independently.

### Thermal printer trigger

The current automatic trigger is staff cash-payment confirmation. If the staff page, browser, and hardware service are on the same Pi, the staff client posts the receipt to `/hardware/print-receipt`.

Set these environment values to the printer's hexadecimal USB IDs:

```bash
export UNIVUE_PRINTER_USB_VENDOR='0000'
export UNIVUE_PRINTER_USB_PRODUCT='0000'
```

Replace the placeholders. Without valid IDs, the service logs simulation mode and does not claim that a physical receipt was printed.

For remote staff, the correct future design is a secured Supabase print-job queue claimed by the Pi. Never expose port 8787 to the public internet.

### If the legacy Arduino/ESP32 version is demonstrated

- Arduino Uno owns the 6×6 array and EEPROM.
- ESP32 serves the local interface and bridges serial messages.
- Uno uses 5 V logic; ESP32 uses 3.3 V logic.
- Uno TX must pass through verified level conversion before ESP32 RX.
- Follow [docs/WIRING.md](../docs/WIRING.md) and do not mix the legacy circuit with Raspberry Pi BCM pin numbers.

---

## 12. Frontend, backend, and code map

| Path | Purpose |
| --- | --- |
| `firmware/esp32/cutte_kiosk_bridge/data/index.html` | Student screen markup |
| `firmware/esp32/cutte_kiosk_bridge/data/styles.css` | Student/shared responsive visual system |
| `firmware/esp32/cutte_kiosk_bridge/data/app.js` | Student navigation, speech, stock, cart, checkout, assistance |
| `firmware/esp32/cutte_kiosk_bridge/data/staff.html` | Staff login and workspace markup |
| `firmware/esp32/cutte_kiosk_bridge/data/staff.css` | Staff design |
| `firmware/esp32/cutte_kiosk_bridge/data/staff.js` | Auth, Realtime, alerts, orders, archive, inventory |
| `firmware/esp32/cutte_kiosk_bridge/data/univue-data.js` | Supabase data layer and hardware-print request |
| `firmware/esp32/cutte_kiosk_bridge/data/supabase-config.js` | Public project URL/key, kiosk code, runtime mode, hardware base URL |
| `firmware/esp32/cutte_kiosk_bridge/data/images` | NU shield and current product images |
| `supabase/migrations` | Versioned schema, policies, indexes, RPC functions, seeds |
| `supabase/functions/create-paymongo-checkout` | Server-side test QR creation |
| `supabase/functions/paymongo-webhook` | Signature verification and payment confirmation |
| `hardware/pi/univue_hardware_service.py` | Button, LEDs, buzzer, printer bridge |
| `simulator/model.js` | Reference 6×6 inventory model and stock rules |
| `simulator/server.js` | Local web/API simulator |
| `scripts/build-pages.js` | Builds `dist` and rewrites paths for Pages |
| `scripts/preview-pages.js` | Serves the Pages build on port 4173 |
| `scripts/export-supabase-public-data.js` | Safe public catalog/inventory recovery export |
| `tests` | Automated model, API, firmware-contract, and Pages tests |
| `.github/workflows/pages.yml` | Test and GitHub Pages deployment workflow |
| `graphify-out/graph.json` | Queryable knowledge graph of the repository |

### Editing rule

Edit the source under `firmware/esp32/cutte_kiosk_bridge/data`. Do not manually edit `dist`; the build deletes and recreates it.

### Branding rule

Preserve:

- UNIVUE name.
- NU Baliwag identity.
- Bulldogs Exchange identity.
- NU shield.
- Current uniform and merchandise photographs.
- Logos and artwork printed on garments.
- Navy, royal blue, white, and gold direction.

The old `websites-master` project was a design and checkout-flow reference only. Do not replace the NU brand with that site's brand.

---

## 13. Local setup and operation

### Requirements

- Git.
- Node.js 20 or newer.
- Internet connection for live Supabase functions.
- Python 3 and the Pi requirements for physical hardware.

### Clone the current primary repository

```powershell
git clone https://github.com/giann0328/UNIVUE.git
Set-Location UNIVUE
npm.cmd test
```

The local working copy currently has two remotes:

- `origin`: `https://github.com/giann0328/UNIVUE.git`
- `old-origin`: `https://github.com/Jester-Penlza/Gr12-NUB.git`

Treat `origin` as the primary repository unless the owner explicitly changes the plan. The older remote is a separate mirror/history and should not receive a push by accident.

### Pages preview

```powershell
npm.cmd run preview:pages
```

- Student: `http://127.0.0.1:4173/`
- Staff: `http://127.0.0.1:4173/staff.html`

### Local live mode

```powershell
npm.cmd start
```

- Student: `http://127.0.0.1:8080/`
- Staff: `http://127.0.0.1:8080/staff.html`

Localhost uses Supabase by default and configures the local hardware base URL.

### Offline simulator

Open:

```text
http://127.0.0.1:8080/?simulator=1
```

This mode uses the in-memory reference inventory. The prototype simulator PIN is documented in the existing README for demonstration use. It is not the live staff password and is not production security.

### Raspberry Pi hardware service

```bash
python3 -m venv .venv
.venv/bin/pip install -r hardware/pi/requirements.txt
export UNIVUE_SUPABASE_PUBLISHABLE_KEY='paste-the-browser-publishable-key-here'
.venv/bin/python hardware/pi/univue_hardware_service.py
```

Never place a service-role key in this environment variable. The Pi service is designed to use the publishable key and restricted RPC.

### Useful commands

```powershell
npm.cmd test
npm.cmd run check:web
npm.cmd run build:pages
npm.cmd run preview:pages
npm.cmd run export:supabase-public
graphify query "your question"
graphify update .
git diff --check
git status --short
```

---

## 14. GitHub deployment

### Primary links

- Primary repository: <https://github.com/giann0328/UNIVUE>
- Primary GitHub Pages site: <https://giann0328.github.io/UNIVUE/>
- Primary staff page: <https://giann0328.github.io/UNIVUE/staff.html>

### Older mirror links

- Older repository: <https://github.com/Jester-Penlza/Gr12-NUB>
- Older deployment: <https://jester-penlza.github.io/Gr12-NUB/>

Verify both links before a presentation. They are separate deployments and can be on different commits.

### Deployment process

Every push to `main` on a repository with the included Pages workflow performs:

1. Repository checkout.
2. Node.js 20 setup.
3. `npm test`.
4. Frontend build into `dist`.
5. GitHub Pages configuration.
6. Artifact upload.
7. Deployment.

If tests fail, the deployment should not continue.

### Important separation

GitHub Pages deploys only the static frontend. It does not automatically:

- Apply Supabase migrations.
- Deploy Supabase Edge Functions.
- Configure Vault secrets.
- Create staff accounts.
- Configure Raspberry Pi services.

Those layers must be updated and verified separately.

---

## 15. Supabase setup, backup, and recovery

### Current public project identity

- Project reference: `scvwqyoyzosgavegjwhh`
- Project URL: `https://scvwqyoyzosgavegjwhh.supabase.co`

The publishable browser key already exists in `supabase-config.js`. Do not replace it with a service-role key.

### Staff account rule

Creating an Auth user alone is not enough. Promote the correct user by inserting a profile from its Auth UUID:

```sql
insert into public.staff_profiles (user_id, full_name, role)
select id, 'UNIVUE Administrator', 'ADMIN'
from auth.users
where email = 'authorized-staff@example.com';
```

Do not store the staff password in this file. Reset it in Supabase Authentication when transferring responsibility.

### Safe public snapshot

```powershell
npm.cmd run export:supabase-public
```

The ignored `output/supabase` folder contains public catalog, inventory, kiosk data, and a public restore SQL file. A successful complete snapshot should contain six products, 36 inventory rows, and one kiosk.

The publishable key cannot export:

- Auth users or passwords.
- Staff profiles.
- Orders and order items.
- Payments and receipts.
- Assistance history.
- Vault secrets or payment keys.

### Complete recovery

1. Create a new Supabase project.
2. Run all migration files in filename order, from `202610090001` through the latest migration.
3. Apply the latest safe public restore file if available.
4. Create the staff Auth user.
5. Add its staff profile.
6. Deploy the two Edge Functions.
7. Configure PayMongo **test** secrets privately in Supabase.
8. Update the public Supabase URL and publishable key in the frontend.
9. Test all public, staff, Realtime, order, payment, and hardware flows.

For a full protected-data backup, use an owner-authorized Supabase backup or PostgreSQL dump and store it privately and encrypted.

### Supabase access from a different Codex account

Authenticate the new account rather than copying an old token:

```powershell
codex mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=scvwqyoyzosgavegjwhh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
codex mcp login supabase
```

Then verify access from Codex and inspect the project before making changes. Use additive migrations; never reset the live database just to make local files match.

---

## 16. Testing and acceptance

### Automated verification

```powershell
npm.cmd test
```

The current suite contains 23 tests across:

- Six items by six sizes.
- Read-only checks.
- Exact stock thresholds.
- Quantity validation.
- Inventory overview.
- Unknown item/size rejection.
- Required kiosk screens and assets.
- Live order RPC contract.
- Payment-credential exclusion.
- Hardware indicator endpoint.
- Authentication and update confirmation.
- Controller-error handling.
- Legacy Arduino/ESP32 contracts.
- Raspberry Pi assistance and local bridge contract.
- GitHub Pages build.
- Staff order-history archiving.
- Server-side PayMongo secrets and signed webhooks.
- Supabase public recovery export.

### Physical acceptance

Follow [docs/TEST_PLAN.md](../docs/TEST_PLAN.md). At minimum, test:

- Correct voltage and common ground.
- Each threshold and exactly one LED.
- One assistance event per button press.
- Buzzer behavior.
- All 36 product-size combinations.
- Invalid quantity rejection.
- Network and controller failure behavior.
- USB printer compatibility and actual print result.
- Touchscreen layout and keyboard focus.

### Completion rule

Do not call the physical prototype complete until actual-result columns are filled. Automated tests passing does not prove wiring, printer, display, or human evaluation.

### After every source change

1. Inspect `git status --short`.
2. Read relevant code and tests.
3. Make the smallest safe change.
4. Run focused checks.
5. Run `npm.cmd test`.
6. Run `graphify update .`.
7. Run `git diff --check`.
8. Scan browser files for accidental secret prefixes.
9. Review the diff.
10. Push only the intended repository and branch.
11. Wait for GitHub Actions.
12. Hard-refresh and verify the deployed result.

---

## 17. Implemented, simulated, and unfinished

### Implemented in code

- Branded student kiosk.
- Product filtering and size stock display.
- Show/hide quantity toggle.
- Browser speech with immediate cancellation on navigation.
- Cart and checkout.
- Atomic database reservation.
- Staff Auth/profile authorization.
- Realtime assistance, orders, payments, and inventory.
- Staff alerts and optional sound.
- Cash confirmation and receipt record.
- PayMongo test QR creation and signed webhook handling.
- Order fulfillment states.
- Unpaid cancel-and-archive with stock return.
- Closed-history archiving without audit deletion.
- Raspberry Pi local service contract.
- Local simulation and Pages deployment.
- Public database recovery export.
- Automated test coverage.

### Implemented as simulation/test behavior

- PayMongo operates in test mode only.
- Printer calls can report simulation when USB IDs/hardware are not configured.
- GPIO uses dummy outputs when hardware libraries or devices are unavailable.
- The local inventory simulator is separate from live Supabase.

### Requires real-device validation or future development

- Final Raspberry Pi GPIO wiring and enclosure.
- Exact touchscreen kiosk autostart and recovery service.
- Actual supported thermal printer and permissions.
- Remote print-job queue.
- Archived-order viewer and restore.
- Staff pagination and filters beyond the newest records.
- Refund workflow.
- Production privacy and data-retention policy.
- Live PayMongo approval and financial operations.
- Official school inventory/accounting integration.

---

## 18. Troubleshooting

### Student kiosk returns `{"error":"NOT_FOUND"}`

- Use `/` or `/index.html`, not a server API path.
- Use the **Student kiosk** relative link from staff.
- Confirm the local server is still running on the expected port.
- For the Pages preview, use port 4173; for the simulator/local server, use port 8080.

### Staff login succeeds but the workspace is unauthorized

- Confirm the Supabase Auth user exists.
- Confirm its UUID has an active `staff_profiles` row.
- Confirm the frontend points to the expected Supabase project.
- Creating the Auth user without the profile is insufficient.

### Items cannot be added to cart

- Confirm a size was selected and the live check completed.
- Confirm quantity is greater than zero.
- Confirm the Supabase client initialized.
- Check the browser console and `check_inventory` response.
- The cart cannot exceed the latest verified stock.

### Order creation fails

- Another order may have reduced stock after the earlier check.
- Check required customer fields.
- Check product active state and live inventory.
- Verify the `place_order` RPC and network.
- Do not bypass the final database check.

### PayMongo QR does not appear

- Use GCASH test selection.
- Confirm the checkout Edge Function is active.
- Confirm test secrets exist privately in Supabase.
- Confirm the request origin is allowed.
- Inspect the Edge Function logs and QR response.
- Never fix this by placing a secret key in browser JavaScript.

### Assistance appears but there is no sound

- Select **Enable alert sound** after login.
- Check browser/device volume.
- Check supported audio and notification settings.

### Physical button does not notify staff

- Check BCM 17 wiring to ground and pull-up behavior.
- Check service logs and internet access.
- Check the Pi publishable-key environment value.
- Check kiosk code, Supabase RPC, staff session, and Realtime.

### LEDs do not change

- Use the local kiosk and hardware service on the same Pi.
- Confirm `hardwareBaseUrl` and port 8787.
- Check BCM numbering, resistor wiring, polarity, permissions, and allowed origin.
- The public HTTPS deployment intentionally does not control the loopback service.

### Receipt does not print

- Use a local staff page on the printer-connected Pi.
- Confirm payment is cash and was confirmed.
- Set the correct USB vendor/product IDs.
- Confirm ESC/POS compatibility and USB permissions.
- Check whether the response says simulation rather than printed.

### Recent-order × cannot remove an order

- Unpaid awaiting-payment orders can be cancelled and archived.
- Cancelled and completed orders can be archived.
- Paid active orders must reach Completed first.
- Confirm archive migrations are applied.

### New code is not visible online

- Confirm the change was made in the source folder, not `dist`.
- Confirm the correct remote and `main` branch were pushed.
- Check the latest GitHub Actions Pages run.
- Verify the deployed commit.
- Hard refresh with `Ctrl+F5`.

### Supabase is closed in the browser

Closing the Supabase Dashboard tab does not stop Supabase. It is a hosted service. The app stops receiving live data only if the project is paused/unavailable, the network is down, credentials/configuration are wrong, or the service is changed.

### Local and deployed apps show different information

They communicate when both use the same Supabase project. Simulator mode is intentionally separate. Verify `runtimeMode`, URL query, project URL, and config.

---

## 19. Presentation script and possible questions

### Short presentation script

> Our project is UNIVUE, an interactive uniform-view and ordering kiosk for NU Baliwag's Bulldogs Exchange. Its main purpose is to reduce uncertainty by showing the live quantity of a selected uniform and size. The student interface was built with HTML, CSS, and JavaScript and is deployed through GitHub Pages. Supabase provides the database, staff authentication, secured functions, transactions, and realtime notifications. Students can check stock, add available items to a cart, place an order, and demonstrate a PayMongo test QR. Staff use a protected workspace to receive assistance calls, confirm payments, prepare orders, issue receipts, and update inventory. A Raspberry Pi runs the touchscreen and connects the physical assistance button, buzzer, LEDs, and optional printer. Every product-size quantity is limited to 30, with Available at 4–30, Low Stock at 1–3, and Out of Stock at zero.

### Why is a database needed?

The current system has multiple clients, persistent stock, accounts, orders, payments, receipts, and realtime assistance. A database provides one consistent source of truth, transaction safety, access control, and recovery. The earlier 36-value Arduino prototype could use EEPROM, but the expanded UNIVUE workflow needs shared persistent records.

### Why use Raspberry Pi instead of only ESP32 or Arduino?

The full interface is a modern browser application with Supabase, authentication, Realtime, QR images, and printing. Raspberry Pi can run Chromium and Python while also controlling GPIO. ESP32 and Arduino are excellent microcontrollers but are not practical full browser hosts for this complete frontend.

### Does checking stock reduce it?

No. Checking and adding to cart are read-only. Stock is reserved only when `place_order` succeeds.

### How is low stock determined?

Zero is Out of Stock, one to three is Low Stock, and four to thirty is Available. The database maximum is 30 for each product and size.

### Are the LED colors shown on the frontend?

The interface shows readable status words and quantity. The green, yellow, and red lights are physical LEDs controlled by the Pi in local mode. The frontend must not pretend an on-screen colored icon is the physical hardware light.

### How does staff receive a help call?

The on-screen or physical button creates an assistance row in Supabase. Realtime sends it to the staff queue, which shows a toast and optional vibration/sound. Staff acknowledge and resolve the request.

### Is the QR payment real?

No. The current integration is PayMongo test mode for classroom simulation. The QR is generated by PayMongo for the exact test amount, but it must not be presented as a live-money system.

### What happens if two students order the last item?

The database rechecks quantities and reserves stock inside a transaction. Only an order with sufficient stock succeeds; the other receives an error instead of creating negative stock.

### Can staff delete old orders?

The interface archives permitted orders rather than deleting audit records. An unpaid order can be cancelled and archived with its stock returned. Closed orders can be hidden while their records remain.

### What is the biggest remaining task?

Complete and record physical Raspberry Pi acceptance tests, configure the exact touchscreen and printer, and add a secure remote print queue if staff will not use the printer-connected Pi.

---

## 20. Transfer to another Codex account

### Files to provide

At minimum, give the new account:

1. Access to the current GitHub repository.
2. This Markdown file.
3. [UNIVUE_COMPLETE_AI_HANDOFF.md](UNIVUE_COMPLETE_AI_HANDOFF.md).
4. [UNIVUE_NEW_AI_START_PROMPT.txt](UNIVUE_NEW_AI_START_PROMPT.txt).
5. The approved research manuscript separately, if its chapters are not in the repository.

### Do not transfer through the handoff

- Staff passwords.
- Raspberry Pi passwords.
- PayMongo secret or live keys.
- Webhook secrets.
- Supabase service-role key or database password.
- GitHub personal access tokens.
- SSH private keys.

Reset or reauthenticate these through the official service.

### Ready-to-paste startup prompt

```text
Continue the UNIVUE capstone from this repository. First read handoff/UNIVUE_COMPLETE_SYSTEM_AND_STUDY_HANDOUT.md, handoff/UNIVUE_COMPLETE_AI_HANDOFF.md, README.md, supabase/README.md, supabase/RECOVERY.md, hardware/pi/README.md, and AGENTS.md. Treat the current GitHub Pages + Supabase + Raspberry Pi architecture as active; treat the Arduino Uno + ESP32 EEPROM architecture as legacy reference. Preserve UNIVUE, NU Baliwag, Bulldogs Exchange, the NU shield, product photos, and garment artwork. Do not reveal or commit passwords, service-role keys, PayMongo secrets, webhook secrets, tokens, or private keys. Inspect git status, current branch, remotes, and recent commits. If graphify-out/graph.json exists, use graphify query before broad code browsing. Run npm.cmd test before and after changes, use additive Supabase migrations, run graphify update ., review the diff, and verify the deployed result. Do not claim hardware or live payment completion without actual evidence.
```

### First-session checklist for the new account

- Confirm repository path and current branch.
- Run `git status --short` and `git log -5 --oneline`.
- Run `git remote -v` and identify the intended push target.
- Read this handout and current README files.
- Run `npm.cmd test`.
- Open the local student and staff pages.
- Authenticate GitHub using the new account if a push is needed.
- Authenticate Supabase MCP using the new account if database work is needed.
- Verify the live site and current deployment commit.
- Verify the hardware physically before changing network, GPIO, or printer configuration.

### Git authors and contributors

Copying a repository copies its commit history and authorship. A contributor may still appear because commits retain their original author. Removing a collaborator does not erase authorship. Rewriting history solely to hide a contributor is risky and can break clones and deployments; preserve legitimate history unless the repository owner has a valid reason and approves a coordinated rewrite.

---

## 21. Security and privacy rules

1. Never commit credentials or secret keys.
2. Browser code may contain only the Supabase publishable key.
3. Keep PayMongo secrets in Supabase Vault/Edge Function secrets.
4. Keep staff actions behind Auth, staff profiles, RLS, and RPC checks.
5. Do not expose the Pi loopback hardware service to the internet.
6. Use PayMongo test mode for demonstration.
7. Do not use real student personal data without school approval.
8. Define retention and authorized access before production use.
9. Archive audit records rather than deleting them for a clean presentation.
10. Rotate any secret that may have been pasted into a chat, screenshot, public file, or commit.

---

## 22. Recommended next work

### Highest priority

1. Run and record the exact Raspberry Pi GPIO acceptance tests.
2. Configure Chromium kiosk autostart and the Python service as a system service.
3. Test the selected 14-inch touchscreen for resolution, touch targets, rotation, and recovery after restart.
4. Test an exact supported USB ESC/POS printer.
5. Create a private, device-authenticated print-job queue if staff are remote.

### Product improvements

6. Add an archived-order viewer with controlled restore.
7. Add pagination and filters for staff history.
8. Add explicit network/offline health indicators.
9. Prepare a privacy, retention, and operational-responsibility document.
10. Create a formal deployment checklist for presentation day.

### Only after approval

11. Consider live PayMongo operation after school and merchant approval.
12. Design refund, reconciliation, settlement, and customer-support processes.
13. Consider integration with official school inventory systems.

---

## 23. Source-of-truth checklist

| Topic | Source |
| --- | --- |
| Current overview | [README.md](../README.md) |
| Complete prior technical handoff | [UNIVUE_COMPLETE_AI_HANDOFF.md](UNIVUE_COMPLETE_AI_HANDOFF.md) |
| Database setup | [supabase/README.md](../supabase/README.md) |
| Database recovery | [supabase/RECOVERY.md](../supabase/RECOVERY.md) |
| Pi hardware | [hardware/pi/README.md](../hardware/pi/README.md) |
| Wiring safety | [docs/WIRING.md](../docs/WIRING.md) |
| Physical test plan | [docs/TEST_PLAN.md](../docs/TEST_PLAN.md) |
| Database truth | `supabase/migrations/*.sql` |
| Student behavior | `firmware/esp32/cutte_kiosk_bridge/data/app.js` |
| Staff behavior | `firmware/esp32/cutte_kiosk_bridge/data/staff.js` |
| Data-access behavior | `firmware/esp32/cutte_kiosk_bridge/data/univue-data.js` |
| Local model and thresholds | `simulator/model.js` |
| Automated verification | `tests/*.test.js` |
| Deployment | `.github/workflows/pages.yml` |
| Repository knowledge graph | `graphify-out/graph.json` |

### Final transfer checklist

- [ ] The new account can access the intended GitHub repository.
- [ ] The correct remote and branch are identified before any push.
- [ ] This file has been read completely.
- [ ] The new account understands current versus legacy architecture.
- [ ] `npm.cmd test` passes.
- [ ] Local student and staff pages open.
- [ ] The public deployment is verified.
- [ ] Supabase access is reauthenticated, not copied.
- [ ] Staff credentials are reset or transferred privately.
- [ ] Payment secrets remain server-side.
- [ ] Database migrations and Edge Functions match the live project.
- [ ] Physical hardware status is reported honestly.
- [ ] The approved research manuscript is checked before changing study claims.

---

## Final reminder

UNIVUE's core identity and purpose must remain stable: it is an NU Baliwag Bulldogs Exchange system centered on accurate uniform stock visibility and staff-supported service. Preserve the branding and garment artwork, keep public stock checking read-only, keep the database maximum at 30 unless the approved study changes, and never describe a simulated payment or untested physical device as fully operational.
