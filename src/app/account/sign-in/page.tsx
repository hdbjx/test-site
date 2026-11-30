import { redirect } from "next/navigation";
import { AuthShell } from "@/components/account/AuthShell";
import { SignInForm } from "@/components/account/SignInForm";
import { getSession } from "@/lib/supabase/account";
import { supabaseConfigured } from "@/lib/supabase/config";
import { pageMetadata } from "@/lib/seo";
import { safeInternalPath } from "@/lib/safe-redirect";

export const metadata = pageMetadata({ title: "Sign in | Every Detail", description: "Sign in to manage your vehicles and bookings.", path: "/account/sign-in", noindex: true });

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string; error?: string }> }) {
  if (!supabaseConfigured) redirect("/book");
  const { mode, next, error } = await searchParams;
  const safeNext = safeInternalPath(next, "/account");
  const session = await getSession().catch(() => ({ state: "signed-out" as const }));
  if (session.state === "customer") redirect(safeNext);

  const signup = mode === "signup";
  return (
    <AuthShell
      crumbs={[{ name: "Account", path: "/account" }, { name: signup ? "Create account" : "Sign in", path: "/account/sign-in" }]}
      kicker="Every Detail account"
      title="Your car, on file."
      lede={<p>Sign in or create an account to see your next detail, your vehicles and your credit. Same login as the Every Detail app.</p>}
    >
      <SignInForm initialMode={signup ? "signup" : "signin"} next={safeNext} linkError={error === "link"} />
    </AuthShell>
  );
}
