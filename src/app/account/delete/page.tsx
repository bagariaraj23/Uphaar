import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";
import { DeleteAccountForm } from "@/components/delete-account-form";
import { getViewer } from "@/lib/auth";

export const metadata: Metadata = { title: "Delete account — Uphaar" };

export default async function DeleteAccountPage() {
  const viewer = await getViewer();

  return (
    <ProsePage
      kicker="Account"
      title="Delete your Uphaar account"
      lede="You can remove your account from this page. App Store and Play Store reviewers can use the same flow."
    >
      <ProseSection title="What is deleted">
        <p>Your email, password hash, Google link, handle, page text, photo, UPI id, sessions, shelf products, claims you made, and chip-ins or Shagun you sent.</p>
        <p>Lists, Secret Santa events, and planner gatherings you organized are removed with their members and items.</p>
      </ProseSection>
      <ProseSection title="What stays">
        <p>Lists others organized may still show an old display name on a claim or contribution until that list is closed. Those records no longer point at a live account.</p>
      </ProseSection>

      {viewer ? (
        <DeleteAccountForm displayName={viewer.displayName} />
      ) : (
        <ProseSection title="Sign in first">
          <p>
            <Link href="/login?next=/account/delete" className="underline underline-offset-4">
              Sign in
            </Link>{" "}
            with the account you want removed, then return here to confirm.
          </p>
          <p>
            If you cannot sign in, email{" "}
            <a href="mailto:privacy@uphaar.app" className="underline underline-offset-4">
              privacy@uphaar.app
            </a>{" "}
            from the address on the account and ask for deletion.
          </p>
        </ProseSection>
      )}

      <p className="text-sm text-muted-foreground">
        See also the{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy note
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="underline underline-offset-4">
          terms
        </Link>
        .
      </p>
    </ProsePage>
  );
}
