import { CircleCheck } from "lucide-react";
import { SendCodeForm, VerifyCodeForm } from "@/components/account/phone-forms";
import { getProfile } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Confirm your phone", description: "Confirm your mobile number.", path: "/account/verify-phone", noindex: true });

const pretty = (p: string) => (p.startsWith("234") ? `0${p.slice(3, 6)} ${p.slice(6, 9)} ${p.slice(9)}` : p);

export default async function VerifyPhonePage({ searchParams }: { searchParams: Promise<{ sent?: string; next?: string }> }) {
  const { sent, next } = await searchParams;
  const profile = await getProfile();
  const phone = profile?.phone ? pretty(profile.phone) : "";
  return (
    <div className="max-w-lg">
      <h1 className="font-display text-4xl text-ink-950">Your mobile number</h1>
      <p className="mt-2 text-ink-700">Buyers and our verification team reach you on this number, so we confirm it with a one-time code.</p>
      {profile?.phone_verified_at && !sent ? (
        <p role="status" className="mt-6 flex items-center gap-2 rounded-[var(--radius-card)] bg-verified-50 p-4 text-sm text-verified-800">
          <CircleCheck className="size-4" aria-hidden /> {phone} is confirmed. To change it, send a code to the new number.
        </p>
      ) : null}
      <div className="mt-8 flex flex-col gap-10">
        {sent ? (
          <div>
            <p className="mb-4 text-sm text-ink-700">We&apos;ve texted a code to {phone}. It expires in 10 minutes.</p>
            <VerifyCodeForm next={next} />
          </div>
        ) : null}
        <div>
          {sent && <p className="mb-3 text-sm font-semibold text-ink-900">Didn&apos;t get it, or wrong number?</p>}
          <SendCodeForm phone={phone} next={next} />
        </div>
      </div>
    </div>
  );
}
