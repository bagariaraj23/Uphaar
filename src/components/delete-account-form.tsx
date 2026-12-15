"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export function DeleteAccountForm({ displayName }: { displayName: string }) {
  const router = useRouter();
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const expected = "DELETE";

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (phrase.trim().toUpperCase() !== expected) {
      setError(`Type ${expected} to confirm.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/api/users/me", { method: "DELETE" });
      router.replace("/?deleted=1");
      router.refresh();
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Could not delete the account.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-lg border border-border p-5">
      <p className="text-sm leading-6 text-muted-foreground">
        Signed in as <span className="text-foreground">{displayName}</span>. This cannot be undone.
        Lists and events you organized are removed. Your page, photo, sessions, and Google link go with them.
      </p>
      <label className="block text-sm">
        <span className="text-muted-foreground">Type {expected} to confirm</span>
        <input
          value={phrase}
          onChange={(e) => setPhrase(e.target.value)}
          autoComplete="off"
          className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2"
          disabled={busy}
        />
      </label>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-11 items-center rounded-lg bg-destructive px-4 text-sm text-destructive-foreground disabled:opacity-60"
      >
        {busy ? "Deleting…" : "Delete my account"}
      </button>
    </form>
  );
}
