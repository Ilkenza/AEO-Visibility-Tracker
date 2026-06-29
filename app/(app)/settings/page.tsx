import { requireUser } from "@/lib/auth/guards";
import { ChangeEmailForm } from "@/components/account/change-email-form";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { DeleteAccount } from "@/components/account/delete-account";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { user } = await requireUser();
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">Account settings</h1>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-1 text-sm font-medium">Email</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          Changing your email requires confirming via a link sent to the new
          address.
        </p>
        <ChangeEmailForm currentEmail={user.email ?? ""} />
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 text-sm font-medium">Password</h2>
        <ChangePasswordForm />
      </section>

      <section className="rounded-xl border border-danger/30 bg-danger/5 p-5">
        <h2 className="mb-3 text-sm font-medium text-danger">Danger zone</h2>
        <DeleteAccount failed={error === "delete_failed"} />
      </section>
    </div>
  );
}
