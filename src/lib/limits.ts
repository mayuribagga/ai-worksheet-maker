// The daily worksheet limit. It's on unless DAILY_LIMIT=off is set in the
// environment (for example in .env.local while testing). The number itself
// lives in the database (supabase/migrations/0003), so DAILY_LIMIT must match it.
export const DAILY_LIMIT_ENABLED = process.env.DAILY_LIMIT !== "off";
export const DAILY_LIMIT = 10;
