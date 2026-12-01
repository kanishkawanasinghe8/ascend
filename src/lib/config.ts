export const APP_NAME = "Ascend";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

/** Without Supabase keys the app shows read-only sample data. */
export const DEMO_MODE = !SUPABASE_URL || !SUPABASE_KEY;

export const TIMEZONE = process.env.NEXT_PUBLIC_APP_TIMEZONE || "Asia/Colombo";
export const CURRENCY = process.env.NEXT_PUBLIC_APP_CURRENCY || "LKR";
