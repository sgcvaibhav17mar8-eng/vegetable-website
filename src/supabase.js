import { createClient } from "@supabase/supabase-js";

const viteEnv = import.meta.env || {};
const runtimeEnv = globalThis.process && globalThis.process.env
  ? globalThis.process.env
  : {};
const supabaseUrl = viteEnv.NEXT_PUBLIC_SUPABASE_URL || runtimeEnv.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = viteEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  || runtimeEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. " +
    "Set both in .env.local or your deployment environment."
  );
}

if (!supabaseKey.startsWith("sb_publishable_")) {
  throw new Error("Use a Supabase publishable key in the browser; secret and service-role keys are not allowed.");
}

export const supabase = createClient(supabaseUrl, supabaseKey);
