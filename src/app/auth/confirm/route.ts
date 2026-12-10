import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";
import { safeNext } from "@/lib/urls";

/** Email confirmation link → session → phone verification (the next step for a new lister). */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const code = url.searchParams.get("code");
  const sb = await supabaseServer();
  let ok = false;
  if (tokenHash && type) ok = !(await sb.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  else if (code) ok = !(await sb.auth.exchangeCodeForSession(code)).error;
  const next = safeNext(url.searchParams.get("next"));
  const after = `/account/verify-phone${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`;
  return NextResponse.redirect(new URL(ok ? after : "/sign-in?error=link", url.origin));
}
