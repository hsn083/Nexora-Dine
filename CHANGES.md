# What changed vs. the uploaded project

## Structure
- Customer pages live in `app/(customer)`, admin pages in `app/admin/(dashboard)` (+ `app/admin/login`). The old `(admin)` / `(customer)` groups
  both claimed `/`, which was one of the build errors. Admin pages are now really under `/admin/...`, matching the sidebar links and middleware.
- `lib/service.ts` + `lib/restaurant.ts` → `lib/services/*` (one file per domain). `lib/payments.ts` → `lib/payments/gateways.ts`.
- `use-toast` moved to `hooks/`. Added `Toaster` (toasts were created but never displayed).
- Removed from the zip: `.next/`, `node_modules/`, build/install logs, `tsconfig.tsbuildinfo`, `.env.local` (use `.env.example`).
- Added: `.gitignore`, `.gitattributes`, `.eslintrc.json`, `README.md`; all files are now UTF-8 / LF.

## Build-breaking problems fixed
- `lib/models/Order.ts` and `Table.ts` were saved as **UTF-16** ("stream did not contain valid UTF-8"). Converted to UTF-8.
- `Category` icon doesn't exist in lucide-react → `LayoutGrid`. Missing `ink` / `cream` colours and `shadow-soft` / `shadow-premium` in Tailwind.
- Next 15: `params` are Promises, `cookies()` is async. `nanoid` has no default export. `use-toast` imported a non-existent export.
- Page that had a JSX syntax error (settings) rewritten.

## Bugs fixed
- **Login could never work:** middleware blocked `/api/admin/auth/login` (wrong public path) and used `jsonwebtoken` on the Edge runtime → now `jose`.
- `lib/service.ts` had `'use server'`, which exposed every DB function (list orders, change status …) as a public endpoint → removed.
- Dashboard/report aggregates compared a string with an ObjectId → always returned 0. Fixed.
- Menu create/update sent `categoryId` but the model field is `category` → items could not be saved.
- Order/Table IDs were generated in `pre('save')` after `required` validation → switched to `pre('validate')`.
- Cart: chosen quantity was ignored, option prices were counted twice, table was overwritten by stale localStorage, checkout redirected before the cart loaded and called hooks after an early return.
- Online payment option was never enabled and created Payments with a gateway value the model rejects.
- `place-order`: duplicate `$set` keys (customer name never saved), cash marked paid immediately.
- Waiter-request API read a `restaurantId` that the schema never provided.

## Security hardening
- Server recalculates every price from the DB; item/add-on/variation names are validated against the menu item of *this* restaurant (clients could previously send their own prices).
- Admin API verifies the signed cookie itself; upload endpoint now checks type and size; order tracking / payment status require the order's tracking token.
- Regex search input is escaped; invalid ids return 404 instead of 500; duplicate keys return 409.
- Next.js upgraded 15.1.0 → 15.5.29 (15.1.0 has known security advisories, incl. a middleware auth-bypass).

## New (the zip contained no `page.tsx` files)
All 21 pages were rebuilt against your existing APIs, models, components and brand colours. If you still have your original pages
elsewhere, they can be dropped into the same folders.

## Customer UI redesign (mobile-first, based on the supplied mockup)
- New phone-frame shell: dark header (logo, Table badge, cart count) + bottom tab bar (Home / Menu / Cart / Orders).
- Home & Menu: hero banner, instant search, category pills, 2-column cards with a quick-add (+) button.
- Item page: full-width photo, option pills, add-ons, quantity stepper, gradient "Add to Cart".
- Cart, Checkout (phone is now optional), "Order Received!" screen with Received → Preparing → Ready steps, Call Waiter / Request Water buttons.
- New `/orders` tab: orders placed from this phone, with live status.
