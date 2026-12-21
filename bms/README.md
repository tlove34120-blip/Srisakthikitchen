# Sri Sakthi Kitchen BMS

This folder is separate from the public website. The root `index.html` is intentionally unchanged.

## Current pages
- `index.html`: BMS navigation
- `daily-orders.html`: admin login, customer reuse by contact number, separate daily order insert, meal-rate setup
- `admin.html`: read-only daily order dashboard with date and company/phone filters
- `config.example.js`: safe configuration template

## Configure Supabase
1. Copy `config.example.js` to `config.js`.
2. Set `url` to the project URL and `publishableKey` to the Supabase publishable/anon key.
3. Do not commit `config.js` and never use a service_role key in browser code.
4. Supabase Auth must contain the intended admin user. The current pages allow only admin UUID `6470eaec-093f-440d-8bf9-0853a9206131`.

## Database expectations
The pages use the existing `customers`, `orders`, and `meal_prices` columns already inspected. Customer reuse depends on the unique `customers.contact_number` index. Meal prices are stored as Breakfast, Lunch and Dinner rows.

The admin user needs appropriate table privileges and RLS access for customers (SELECT/INSERT/UPDATE), orders (SELECT/INSERT), and meal_prices (SELECT/INSERT/UPDATE). Existing policies do not automatically grant SQL table privileges.

## Not yet implemented
Monthly consolidated invoices, invoice PDF/email/WhatsApp delivery, payment ledger workflows, quotations, leads, WhatsApp webhook, scheduled follow-ups, rate limiting, and automated tests are separate milestones. Do not treat this initial BMS module as production-complete until permissions and end-to-end tests pass.
