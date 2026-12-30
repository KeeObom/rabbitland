# Rabbit Land Agribusiness — Website

A Next.js 14 (App Router) site for Rabbit Land Agribusiness, Port Harcourt:
buy live rabbits and farm supplies online, register for live online
training, and pay securely with Paystack. Pickup in Port Harcourt or
delivery nationwide. A WhatsApp chat bubble is on every page.

## What it does

- **Buy Rabbits** (`/shop/rabbits`) — live rabbits with breed, sex, age,
  weight, purpose and live stock counts ("Only 3 left", "Sold out").
- **Shop** — feed, cages, manure, accessories, all from the same catalogue.
- **Cart → Checkout** — customer details, pickup or delivery zone (fee added
  to the total), then full payment on Paystack. Stock is reduced
  automatically once payment is confirmed.
- **Online Training** (`/training`) — upcoming sessions with seats left;
  register and pay in one step.
- **WhatsApp** — floating chat bubble, plus "Order on WhatsApp" on every
  product with the order pre-filled.
- **Contact form** — messages are saved to the database.

Without Supabase/Paystack keys the site still runs on the placeholder data
in `lib/data/`, and payment buttons explain that online payment isn't on yet.

## Setup

### 1. Install and run

```bash
npm install
cp .env.example .env.local   # then fill it in (steps 2–4)
npm run dev
```

Open http://localhost:3000

### 2. Supabase (database)

1. Create a project at https://supabase.com
2. **SQL Editor → New query**, paste the contents of `supabase/schema.sql`, click **Run**.
   This creates the tables and loads PLACEHOLDER products and training sessions.
3. **Project Settings → API**: copy the Project URL into `SUPABASE_URL` and
   the `service_role` key into `SUPABASE_SERVICE_ROLE_KEY`.

### 3. Paystack (payments)

1. **Settings → API Keys & Webhooks**: copy the **secret** key into
   `PAYSTACK_SECRET_KEY` (start with the `sk_test_` key).
2. Once the site is deployed, set the **Webhook URL** to
   `https://YOUR-DOMAIN/api/paystack/webhook`. This confirms payments even
   if a customer closes their browser before returning to the site.

### 4. Your details

Edit `lib/config.js`: phone, email, pickup location and **delivery fees**
(currently placeholders). The WhatsApp number is set in `lib/config.js` (`whatsappNumber`).

### Testing a payment

With test keys, use Paystack's test card `4084 0840 8408 4081`, any future
expiry, CVV `408`, PIN `0000`, OTP `123456`.

## Admin area — running the business day to day

Go to **/admin** (e.g. http://localhost:3000/admin) and log in with the
`ADMIN_PASSWORD` from `.env.local`.

| Page | What you can do |
| --- | --- |
| **Dashboard** | Orders waiting, this month's sales, unread messages, low stock, upcoming classes |
| **Orders** | See paid orders, WhatsApp the customer, mark as processing → dispatched → completed, or cancel. "Unpaid / abandoned" lists checkouts that weren't paid |
| **Products** | Add rabbits and products, change prices and stock, upload photos, hide products from the site |
| **Training** | Create sessions, see who registered and paid, copy all emails/phones to send the class link |
| **Messages** | Contact-form messages. Reply, then mark as done |

Changes show on the live site straight away. You can still use the Supabase
Table Editor for anything the admin area doesn't cover.

## Order alerts to you (email + WhatsApp)

You get an alert for every **paid order**, **paid training registration**
and **contact-form message**. Set up either channel, or both. Each one only
switches on when its keys are in `.env.local`.

**Email (Resend, free tier)**
1. Sign up at https://resend.com with the email you want alerts on.
2. **API Keys → Create API key** and put it in `RESEND_API_KEY`.
3. Put that same email in `OWNER_EMAIL`.
   (To send *from* your own address, such as orders@yourdomain.com, verify a
   domain in Resend later and set `EMAIL_FROM`.)

**WhatsApp (CallMeBot, free for messages to your own number)**
1. Open https://www.callmebot.com/blog/free-api-whatsapp-messages/ on your phone
   and save the bot number it shows in your contacts. The number changes from
   time to time, and if the page says the bot is full, try again in a few days.
2. On WhatsApp, send that contact: `I allow callmebot to send me messages`
3. It replies with your API key. Put it in `CALLMEBOT_APIKEY`, and your number
   (with +234) in `CALLMEBOT_PHONE`.

Restart `npm run dev` after editing `.env.local`.

## Selling rabbits: breeds, age groups and sex

Each **breed** is one product. On its page the customer chooses:
- **Age group**, which sets the price: Weaner, Grower, Mature or Older
- **Buck or doe**, at the same price

Setup: run `supabase/migrations/002_rabbit_breeds_and_ages.sql` once in the SQL
Editor. It creates the age groups and prices, adds the 13 breeds, hides the old
placeholder rabbits, and updates payment handling so stock goes down per
breed, age and sex.

In the admin area:
- **Rabbit prices:** change the price or age wording of each age group, for all breeds at once
- **Products → (a breed) → Stock:** how many bucks and does you have at each age.
  `0` = none, empty = available but not counted

Photos: upload `<breed-slug>.jpg` to the `product-images` bucket (e.g. `new-zealand.jpg`,
`japanese-harlequin.jpg`), or upload from the admin product page.

## Confirmation emails to customers

Once `EMAIL_FROM` is set (with your domain verified in Resend), customers get
a branded email after paying:
- **Order confirmation:** items, total paid, pickup or delivery details
- **Training confirmation:** class, date and time, platform, fee paid

Customer replies go to `EMAIL_REPLY_TO`, or to `OWNER_EMAIL` if that isn't set.

### Editing the design in Resend (optional)

By default the site uses the built-in designs in `lib/email-templates.js`.
To edit them in Resend's visual editor instead:

1. **Resend → Templates → Create template**, then import or paste the HTML from
   `emails/order-confirmation.html`.
2. Add these **variables** (exact names):
   `CUSTOMER_NAME, ORDER_REF, ITEMS_HTML, SUBTOTAL, DELIVERY_LABEL, DELIVERY_FEE, TOTAL, DELIVERY_DETAILS_HTML, NEXT_STEP`
3. Set the alias to `order-confirmation`, use **Send test email** to check it, then click **Publish**.
   Only published templates can be sent.
4. Put the alias (or template ID) in `RESEND_TEMPLATE_ORDER`.
5. Repeat for `emails/training-confirmation.html` → `RESEND_TEMPLATE_TRAINING`, with the variables
   `CUSTOMER_NAME, REFERENCE, SESSION_TITLE, SESSION_DATE, SESSION_DURATION, PLATFORM, AMOUNT`

If a Resend template ever fails to send, the site automatically falls back to
the built-in design, so the customer still gets their email. Avoid putting
variables inside link addresses (`href`) in Resend templates.

After editing `lib/email-templates.js`, run `npm run emails:export` to refresh the `emails/*.html` files.

## Product photos

Run `supabase/storage.sql` once in the SQL Editor to create the public
`product-images` bucket. Then upload photos from **Admin → Products → (product) → Photo**.

Or upload directly in Supabase:

1. Name each photo after the product's `slug` and upload it to **Storage → product-images**:
   `nzw-weaner-8wk.jpg`, `californian-breeding-doe.jpg`, `starter-trio.jpg`, …
2. The photo appears on the site within about a minute. Products without a
   photo keep showing the placeholder.

To use a different file name or a `.png`/`.webp`, type the file name (or a
full image URL) into that product's `image_url` column.

Tips: landscape (4:3) photos around 1200×900px, under ~500 KB, good daylight,
plain background. Real photos of your own animals build far more trust than stock images.

## Deploying

Vercel is the easiest: import the GitHub repo, add the four environment
variables from `.env.example` (with your real domain in
`NEXT_PUBLIC_SITE_URL`), deploy, then set the Paystack webhook URL.

## Stack

- **Next.js 14** (App Router) + React 18
- **Tailwind CSS** for styling
- Cart state via React Context, persisted in `localStorage`
- Supabase (Postgres) via its REST API — no extra npm packages
- Paystack for payments (server-side initialize + verify + webhook)

## Project structure

```
app/
  page.js                 → Home
  about/page.js           → About Us
  rabbits/page.js         → About Rabbits + photo gallery
  consultancy/page.js     → Consultancy packages
  shop/page.js            → Full shop / all products
  shop/[category]/page.js → Category pages (feed, cages, manure, accessories)
  product/[slug]/page.js  → Single product detail + add to cart
  cart/page.js            → Cart (view, edit quantities)
  checkout/page.js        → Details + pickup/delivery + pay with Paystack
  checkout/verify/page.js → Payment confirmation (orders & training)
  training/page.js        → Upcoming online training sessions
  training/[slug]/page.js → Session details + registration form
  contact/page.js         → Contact form (saved to Supabase)
  admin/login             → Admin password login
  admin/(protected)/...   → Dashboard, orders, products, training, messages
  admin/actions.js        → All admin save/update actions (login-checked)
  api/checkout            → Creates order, starts Paystack payment
  api/training/register   → Creates registration, starts Paystack payment
  api/contact             → Saves contact messages
  api/paystack/webhook    → Paystack payment notifications

components/
  Navbar.js, Footer.js
  CartProvider.js         → cart context + localStorage persistence
  WhatsAppBubble.js       → floating WhatsApp chat button
  ProductImage.js         → real photo if image URL set, else placeholder
  StockBadge.js           → "Only X left" / "Sold out"
  TrainingRegisterForm.js
  ProductCard.js / ProductPurchasePanel.js
  ImageSwatch.js          → placeholder "photo" swatches (see below)
  ArcDivider.js           → the sunrise-arc section divider (signature visual)

lib/
  config.js               → business details, WhatsApp number, delivery fees
  catalog.js              → reads products & sessions (Supabase or fallback)
  supabase.js, paystack.js, fulfil.js, notify.js → server-only helpers
  admin-auth.js, admin-data.js → admin login + admin database reads
  data/                   → placeholder fallback data + breed/care info

supabase/schema.sql       → database tables, payment functions, starter data
supabase/storage.sql      → public bucket for product photos
```

## Design notes

- Colors: forest green `#1B3B1F`, gold `#C79A3D`, cream `#F5EFE1`, charcoal
  text `#2B2620`, sage `#7C9473` — pulled from the logo.
- Type: **Fraunces** for display/headings, **Inter** for body text,
  **IBM Plex Mono** for prices, labels and data (the "farm ledger" feel).
- The curved divider between sections (`ArcDivider.js`) echoes the
  rising-sun arc in the logo badge — it's the one recurring signature shape
  used through the site.
