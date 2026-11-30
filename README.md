# Mayuri Teaches: AI Worksheet Maker

A web app that generates printable worksheets for any Ontario curriculum topic from Grades 1 to 8. Teachers, parents and tutors browse a Grades 1 to 8 resource library, pick a topic, and the app uses an LLM to write a worksheet, quiz, unit test, study notes or reading activity with an answer key, saves it to their account, and exports it as a branded PDF.

## Features

- **Resource library**: topics with subtopics for Mathematics, English, Core French, French Immersion, Social Studies, History and Geography, organized by grade, subject and strand, with search, filters and per-topic resource pages. Science and Technology is also available in the worksheet maker.
- **Six kinds of resources**: worksheets, practice activities, quizzes, unit tests (organized by Ontario's four achievement categories), study notes and reading comprehension, all with answer keys.
- **Designed for each grade**: every request is built from a profile of the student's age group (Grades 1–2, 3, 4–6 and 7–8) covering language, instructions, thinking level, length and layout, plus subject guidance by grade (for example, Core French instructions move from English to French as grades go up). One of 20 worksheet designs is picked at random for the grade and subject, so worksheets don't all follow the same template, and the result is checked against the grade (length, passage size, written answers).
- **Drawings and pictures**: ten-frames, number lines, fraction models, bar graphs, clocks, grid maps, shapes and counting pictures are drawn by the site from the worksheet data, so they're always accurate and look the same on screen, in print and in PDFs. Younger grades get bigger type, handwriting lines, answer boxes and task cards. Pictures are [Twemoji](https://github.com/jdecked/twemoji) (CC BY 4.0).
- **Structured AI generation**: resources come back from Claude as validated JSON with seven question types (multiple choice, true or false, fill in the blank, matching, short answer, long answer, show your work) plus reading passages, data tables, rule boxes and word banks, not free text.
- **Accounts and saved worksheets**: email sign-up with password rules, and a "My worksheets" page to reopen or delete past worksheets.
- **Printable PDFs**: a Letter-size print layout with marks per question, followed by a filled-in answer key, exported with the browser's Save as PDF. French resources print with French labels.
- **Editing before download**: change any text, answer or mark, reorder or delete questions and sections, or add new questions, notes, readings, word banks and tables. Edits are validated like generated worksheets and saved, so the PDF and print versions include them.
- **English and French**: English follows the 2023 Ontario Language curriculum. Science, Social Studies, History and Geography can be made in English or in French for French Immersion classes, with French instructions, vocabulary and labels throughout.
- **Remembered choices**: the generator keeps every choice after each worksheet and between visits (in the browser), until the user resets them. Links from the library still pre-fill it.
- **Premium community library**: users can share a worksheet or lesson with the Premium community when they make it, or later from My worksheets. New worksheets are shared by default (the generator has a switch to keep one private), and shared worksheets show no names. Premium members can search and filter the library by grade, subject, topic, language and type, preview, view and download. Row-level security enforces who can see what.
- **Daily limit and Premium**: free accounts can make 10 resources a day, enforced in the database. Premium ($10/month, through Stripe) removes the limit. Stripe Checkout handles sign-up, the Stripe billing portal handles card changes and cancellations, and webhooks keep each account's plan in sync through renewals, failed payments and cancellations.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend and server | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Auth and database | Supabase (Postgres, Auth, row-level security) |
| AI | Claude API (`claude-haiku-5-5`) with tool use for structured output |
| Validation | Zod |
| Payments | Stripe (Checkout, Billing portal, webhooks) |

## How it works

1. The user picks a grade, subject, topic and kind of resource, often straight from a library topic page. The server checks the choice against the curriculum data, since form values can be changed in the browser.
2. A Postgres function counts the request against the user's daily limit. The limit lives in the database, so it can't be bypassed from the client, and the check-and-increment happens in one statement so simultaneous requests can't both slip through.
3. The server calls Claude with a `save_worksheet` tool whose input schema is generated from a Zod schema, and forces Claude to use that tool. A style guide in the system prompt, based on a review of real classroom worksheets, sets the quality bar, with extra guidance per subject. The reply is validated (schema, blank counts, unique choices and matches, table shapes, and what each kind of resource needs). If it fails, the problem is sent back to Claude as a tool error so it can fix it once.
4. The worksheet is saved as JSON in Postgres. Row-level security policies make sure users can only read or delete their own worksheets.

### Project structure

```
src/
  app/            Pages, server actions and route handlers
    library/      Grade, subject and topic pages
    generate/     Topic picker and worksheet generation
    worksheets/   Saved worksheets, detail view and print layout
    login/        Sign in, sign up and sign out
  components/     Shared UI (header, worksheet views, forms)
  data/           Curriculum library (one file per subject), resource kinds, samples
  lib/            Supabase clients, worksheet schema, branding
  proxy.ts        Refreshes sessions and redirects by sign-in status
supabase/
  migrations/     Database tables, security policies and functions
```

## Running it locally

**Requirements:** Node.js 22 or newer, a free [Supabase](https://supabase.com) project, and a Claude API key from [platform.claude.com](https://platform.claude.com).

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase URL, Supabase publishable key and Claude API key. For Premium, also fill in the Stripe and Supabase secret keys (see [Setting up Premium](#setting-up-premium)).
3. In the Supabase SQL Editor, run the files in `supabase/migrations/` in order.
4. In Supabase, go to **Authentication → URL Configuration** and add `http://localhost:3000/**` as a redirect URL.
5. Start the development server:
   ```bash
   npm run dev
   ```
6. Open [http://localhost:3000](http://localhost:3000).

## Setting up Premium

Premium uses [Stripe Billing](https://docs.stripe.com/billing): Stripe Checkout for sign-up, the customer portal for card changes and cancellations, and webhooks to keep each account's plan in sync. Develop in a Stripe [sandbox](https://docs.stripe.com/sandboxes) (a separate test environment), not live mode.

1. Install the Stripe CLI (`npm install -g @stripe/cli`, or `brew install stripe/stripe-cli/stripe`) and run `stripe login`. No account yet? `stripe sandbox create` makes a test account without signing up.
2. Put your sandbox's secret key in `.env.local` as `STRIPE_SECRET_KEY`, then run `npm run stripe:setup`. It creates the Premium product with a $10.00 CAD monthly price and prints the `STRIPE_PRICE_ID` line to add to `.env.local`.
3. Add your Supabase secret key (Project Settings → API Keys) as `SUPABASE_SECRET_KEY`. It's only used by the webhook.
4. In the dashboard, under **Settings → Billing → Customer portal**, turn on updating payment methods, invoice history and cancelling (at the end of the billing period).
5. Webhooks: while developing, run `npm run stripe:listen` in a second terminal and copy the `whsec_…` secret it prints into `STRIPE_WEBHOOK_SECRET`. When you deploy, add an endpoint at `https://your-site/api/stripe/webhook` with these events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`, `invoice.paid`, `invoice.payment_failed`, `radar.early_fraud_warning.created` and `charge.dispute.created`.
6. Under **Settings → Billing → Revenue recovery**, choose how many times to retry failed payments, and cancel the subscription if all retries fail. Members keep Premium while a payment is being retried.

Test with card `4242 4242 4242 4242` (any future date and CVC). `4000 0000 0000 0341` lets you subscribe and then fails the renewal, and `stripe trigger radar.early_fraud_warning.created` tests the fraud path.

**Going live:** use a [restricted API key](https://docs.stripe.com/keys#limit-access) (`rk_live_…`) as `STRIPE_SECRET_KEY` instead of the full secret key. The site needs write access to Customers, Checkout Sessions, Customer portal and Subscriptions, and read access to Invoices and Prices. Keep live keys in your hosting provider's environment variables, never in a committed file. Also work through Stripe's [go-live checklist](https://docs.stripe.com/get-started/checklist/go-live).

**Sales tax:** new Stripe accounts sell digital products through [Managed Payments](https://docs.stripe.com/payments/managed-payments/how-it-works) by default: Stripe acts as the seller, works out and collects sales tax (like HST) for each customer, and charges an extra fee for it. That needs a tax code on the product; `npm run stripe:setup` sets `txcd_10105001` (AI as a Service, personal use). To handle tax yourself instead, turn Managed Payments off in **Settings → Managed Payments**.

## Testing

```bash
npm test           # unit tests (Vitest)
npm run lint       # ESLint
npm run typecheck  # TypeScript
```

The tests cover worksheet validation (including the checks that catch Claude's mistakes), the curriculum data, links into the worksheet maker, the TPT cover lookup, the prompt sent to Claude and PDF generation. GitHub Actions runs all three checks on every push.

## Roadmap

- Evaluation pipeline: automatically check answer correctness (SymPy for math) and track quality across prompt and model changes
- Question difficulty classifier: TF-IDF baseline compared with a fine-tuned DistilBERT model
- Curriculum retrieval (RAG) with embeddings in pgvector
- A fine-tuned open model for math worksheets, compared with Claude on accuracy and cost
