"use client";

import { useState } from "react";
import { deleteAccount } from "@/lib/account/actions";

export function DeleteAccount({ failed }: { failed?: boolean }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Permanently delete your account and all projects, questions, competitors,
        and runs. This cannot be undone.
      </p>
      {failed ? (
        <p className="text-sm text-danger">
          Couldn&apos;t delete your account. Please try again.
        </p>
      ) : null}

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-lg border border-danger/40 px-4 py-2 text-sm text-danger transition hover:bg-danger/10"
        >
          Delete my account
        </button>
      ) : (
        <form action={deleteAccount} className="flex items-center gap-3">
          <span className="text-sm font-medium">Are you sure?</span>
          <button
            type="submit"
            className="rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
          >
            Yes, delete everything
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="rounded-lg border border-border px-4 py-2 text-sm transition hover:bg-muted"
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
