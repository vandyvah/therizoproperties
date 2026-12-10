import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/layout";
import { SignUpForm } from "@/components/account/auth-forms";
import { getUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import { safeNext } from "@/lib/urls";

export const metadata = pageMetadata({ title: "Create a lister account", description: "List verified property on Therizo.", path: "/sign-up", noindex: true });

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <Container size="narrow" className="py-14 sm:py-20">
      <div className="mx-auto max-w-lg">
        <h1 className="font-display text-4xl text-ink-950">List your property</h1>
        <p className="mt-2 text-ink-700">Create an account, add your property and documents, and we verify it before it goes live. Buyers never pay Therizo.</p>
        <div className="mt-8"><SignUpForm next={next !== "/account" ? next : undefined} /></div>
        <p className="mt-6 text-sm text-ink-700">Already have an account? <Link href={next !== "/account" ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"} className="font-semibold text-verified-700 underline">Sign in</Link></p>
      </div>
    </Container>
  );
}
