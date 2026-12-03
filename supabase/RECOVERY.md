# UNIVUE Supabase recovery guide

This repository contains the database structure needed to rebuild UNIVUE. Keep the repository private if future migrations contain non-public information, and never commit database passwords, service-role keys, PayMongo secret keys, or staff passwords.

## What is already recoverable

- `supabase/migrations/` recreates the tables, constraints, indexes, Row Level Security policies, RPC functions, Realtime publications, and the default six-product/36-size inventory seed.
- `supabase/functions/` contains the PayMongo checkout and webhook Edge Function source.
- `npm run export:supabase-public` reads the live public catalog and writes JSON, CSV, and a recovery SQL file to `output/supabase/`.
- `output/supabase/public-data-restore.sql` restores the latest exported products, quantities, and kiosk settings after the migrations are applied.

The `output/` directory is intentionally ignored by Git so local database snapshots are not accidentally published through GitHub Pages.

## Rebuild a new Supabase project

1. Create a new Supabase project.
2. In the new project's SQL Editor, run every file in `supabase/migrations/` in filename order, from `202610090001_...` through the latest migration.
3. Run `output/supabase/public-data-restore.sql` to replace the default catalog and stock with the most recently exported public values.
4. Create the staff user under Authentication > Users. Do not reuse or commit a presentation password.
5. Promote that Auth user by running the staff-profile SQL shown in `supabase/README.md` with the authorized email address.
6. Deploy both Edge Functions from `supabase/functions/` and configure their PayMongo test secrets in Supabase. Secrets cannot be reconstructed from this repository or public export.
7. Replace `supabaseUrl` and `supabasePublishableKey` in the kiosk configuration with the new project's URL and publishable key.
8. Test catalog reads, size-level stock, staff sign-in, assistance requests, order placement, payment simulation, order updates, Realtime notifications, and the Raspberry Pi bridge before changing the public deployment.

## What the public export does not contain

The publishable browser key cannot read protected tables. Therefore the automatic public export does not include:

- Auth users or passwords
- `staff_profiles`
- orders and order items
- payments and receipts
- assistance requests and inquiry logs
- Vault secrets, Edge Function secrets, or PayMongo keys

For a complete disaster-recovery backup, use an owner-authorized Supabase database backup or CLI/PostgreSQL dump. Store that dump privately and encrypted. Do not place it in this repository or the GitHub Pages deployment.

## Refresh the safe local snapshot

From the repository root, run:

```powershell
npm run export:supabase-public
```

A successful run should currently report 6 products, 36 inventory rows, and 1 kiosk. Review `output/supabase/export-manifest.json` for the timestamp, row counts, and each table's `live` or `cached` source. If Supabase is temporarily unreachable, the exporter preserves the last complete verified table file instead of replacing it with incomplete data.
