import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/supabase/config";
import { supabaseServer } from "@/lib/supabase/server";

export interface Profile {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  account_type: "agent" | "developer" | "owner" | null;
  company: string | null;
  agent_reg_body: string | null;
  agent_reg_number: string | null;
  phone_verified_at: string | null;
}

/** The signed-in user (verified with Supabase Auth, not just read from the cookie). */
export const getUser = cache(async () => {
  if (!supabaseConfigured()) return null;
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getUser();
  if (!user) return null;
  const sb = await supabaseServer();
  const { data } = await sb
    .from("profiles")
    .select("user_id, full_name, email, phone, account_type, company, agent_reg_body, agent_reg_number, phone_verified_at")
    .eq("user_id", user.id)
    .maybeSingle();
  return (data as Profile | null) ?? null;
});

export const isStaff = cache(async () => {
  const user = await getUser();
  if (!user) return false;
  const sb = await supabaseServer();
  const { data } = await sb.rpc("is_staff");
  return data === true;
});

export async function requireUser(next = "/account") {
  const user = await getUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireStaff(next = "/command-center") {
  const user = await requireUser(next);
  if (!(await isStaff())) redirect("/account?notice=staff-only");
  return user;
}
