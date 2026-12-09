/** Supabase is optional in preview builds: without it the site runs on sample data and sign-in is off. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Public URL of a file in the public listing-media bucket. */
export const mediaUrl = (path: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/listing-media/${path.split("/").map(encodeURIComponent).join("/")}`;
