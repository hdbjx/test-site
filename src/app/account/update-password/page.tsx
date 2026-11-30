import { AuthShell } from "@/components/account/AuthShell";
import { UpdatePasswordForm } from "@/components/account/UpdatePasswordForm";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Set a new password | Every Detail", description: "Set a new password.", path: "/account/update-password", noindex: true });

export default function UpdatePasswordPage() {
  return (
    <AuthShell crumbs={[{ name: "Account", path: "/account" }, { name: "New password", path: "/account/update-password" }]} kicker="Every Detail account" title="Set a new password." lede={<p>Pick something at least 8 characters long. It works on the website and in the app.</p>}>
      <UpdatePasswordForm />
    </AuthShell>
  );
}
