# Mayuri Teaches - AI Worksheet Maker

Mayuri Teaches is a web app for creating printable learning resources based on Ontario curriculum topics for Grades 1–8. Teachers, parents, and tutors can browse topics, generate a resource with an answer key, edit it, and save it to their account.

I built it to make AI-generated resources more useful in practice. Instead of returning a block of text, the app generates structured questions and passages, checks the output, and lays it out for printing.

## Features

- **Curriculum library:** Browse topics by grade, subject, and strand, or search for a specific topic.
- **Six resource types:** Generate worksheets, practice activities, quizzes, unit tests, study notes, and reading comprehension activities.
- **Grade-aware generation:** Instructions, question length, language, and layout change based on the student's grade and subject.
- **Editable results:** Change questions, answers, and marks; add sections; and save your edits before printing.
- **Print-ready layouts:** Resources include answer keys and can be printed or saved as PDFs through the browser. The app draws visuals such as number lines, fraction models, clocks, and graphs from worksheet data.
- **Accounts and sharing:** Save resources to your account and, with Premium, browse worksheets shared with the community. Supabase row-level security controls access to saved and shared content.

The app supports English resources and French resources for selected French Immersion subjects.

## Built with

- **Next.js 16, React 19, TypeScript, Tailwind CSS 4** for the app
- **Claude API** for content generation
- **Zod** for validating generated resources and user edits
- **Supabase** for PostgreSQL, authentication, and row-level security
- **Stripe** for Premium subscriptions and billing

## How generation works

The user chooses a grade, subject, topic, and resource type. The server checks those selections against the curriculum data, then asks Claude to return structured content through a tool defined from a Zod schema.

Before saving anything, the app checks the response for issues such as missing answers, duplicate choices, and incorrectly shaped tables. If a response fails validation, Claude gets one chance to correct it. Validated resources are saved in PostgreSQL and rendered in an editable, printable layout.

Free accounts can generate 10 resources per day. That limit is enforced in the database rather than only in the browser.

## Run locally

You'll need Node.js 22+, a [Supabase](https://supabase.com) project, and a [Claude API key](https://platform.claude.com).

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and add your Supabase URL, Supabase publishable key, and Claude API key.
3. Run the SQL files in `supabase/migrations/` in order using the Supabase SQL Editor.
4. In Supabase Authentication → URL Configuration, add `http://localhost:3000/**` as a redirect URL.
5. Start the app:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). Stripe isn't required to try the core worksheet maker.

### Optional: Premium billing

Premium uses Stripe Checkout, the Billing portal, and webhooks. Use a Stripe sandbox for local development. Add the Stripe and Supabase secret keys described in `.env.example`, run `npm run stripe:setup` to create the subscription price, and run `npm run stripe:listen` to forward webhooks locally. Never commit `.env.local` or live API keys.

## Checks

```bash
npm test
npm run lint
npm run typecheck
```
