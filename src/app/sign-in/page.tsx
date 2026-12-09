import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/layout";
import { SignInForm } from "@/components/account/auth-forms";
import { getUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Sign in", description: "Sign in to manage your Therizo listings.", path: "/sign-in", noindex: true });

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; confirmed?: string }> }) {
  const { next, confirmed } = await searchParams;
  if (await getUser()) redirect(next?.startsWith("/") ? next : "/account");
  return (
    <Container size="narrow" className="py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-4xl text-ink-950">Sign in</h1>
        <p className="mt-2 text-ink-700">For owners, agents and developers listing on Therizo.</p>
        {confirmed && <p role="status" className="mt-5 rounded-[var(--radius-card)] bg-verified-50 p-4 text-sm text-verified-800">Email confirmed. Sign in to continue.</p>}
        <div className="mt-8"><SignInForm next={next} /></div>
        <p className="mt-6 text-sm text-ink-700">New to Therizo? <Link href="/sign-up" className="font-semibold text-verified-700 underline">Create an account</Link></p>
      </div>
    </Container>
  );
}
