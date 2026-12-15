import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";

export const metadata: Metadata = { title: "Privacy — Uphaar" };

export default function PrivacyPage() {
  return (
    <ProsePage
      kicker="Privacy"
      title="What Uphaar keeps, and who can see it"
      lede="15 December 2026. Uphaar is a shared list for a gift, a cash blessing, a private swap, and a gathering plan. It is not a shop."
    >
      <ProseSection title="Your account">
        <p>An account holds your name, email, a password that is stored as a hash, and a handle that becomes your page address. Uphaar does not ask for a birth year.</p>
        <p>Signing in with Google gives Uphaar the email Google has verified and the name on that account. Uphaar checks Google’s signed token. It does not see the Google password, and it does not keep a Google access token. A new Google account chooses a page name and a password before the rest of Uphaar opens. An email that already has a password is not taken over by Google until you sign in and link it yourself. Google can be removed later, once a password is set.</p>
      </ProseSection>
      <ProseSection title="Your page">
        <p>You can add a photo, a short note, likes, things to skip, sizes, a city, and what a good gift looks like. Products you put on the shelf stay on that page. They are not a list until someone makes one.</p>
        <p>The page at your handle opens for anyone who has the link. People, the signed-in directory, shows you to people you already share a list with. It shows you to everyone else only if you turn that on. Turning it off does not hide the direct link, and it does not hide you from someone linking a list to your name.</p>
      </ProseSection>
      <ProseSection title="Birthday">
        <p>If you set a birthday, Uphaar stores the month and the day. It does not store the year, and it does not send a reminder. The date shows on your page, next to the rest of what you chose to write.</p>
      </ProseSection>
      <ProseSection title="A list">
        <p>Anyone with the list link can read it. The person the list is for sees that a gift is taken, not who claimed it. The person who made the list for them sees the name, so they can run the day. On a list you made for yourself, you do not see who claimed. A secret swap or a kitty hides the name from everyone.</p>
        <p>A claim is a reservation. It tells the list that this gift is spoken for. Uphaar does not buy the product, charge you for it, or share your account with the shop. The purchase happens on the shop, when you choose to make it.</p>
      </ProseSection>
      <ProseSection title="The pot and Shagun">
        <p>By default, chip-ins and Shagun are peer-to-peer UPI: the gifter pays the receiver’s UPI id in an app such as GPay or PhonePe. Uphaar stores a pending amount, then the organizer or receiver marks it received after they see the credit. Uphaar does not see the bank transfer and does not store card numbers.</p>
        <p>If the server is switched to Razorpay mode, payments go through Razorpay Checkout into Uphaar’s merchant account instead, and stay unpaid until Razorpay confirms them.</p>
        <p>On a named pot or named Shagun, the person receiving sees who paid and how much once confirmed. On an anonymous pot or anonymous Shagun, they do not. Shagun is off until you turn it on and, in P2P mode, add a UPI id. Closing the envelope stops new blessings; it does not pay out. Standing Shagun envelopes are not shown in your ordinary list of occasions.</p>
      </ProseSection>
      <ProseSection title="Secret Santa">
        <p>A Secret Santa event keeps membership, clues, and the draw inside that event. You only learn your own giftee. Uphaar does not show the full pairing list to members or to the organizer until Reveal Day. The giftee sees a codename for clues, not the Santa’s real name, until then. Only the Santa sees the giftee’s wishlist for that event. Joining a Santa does not put anyone on People.</p>
      </ProseSection>
      <ProseSection title="Event Planner">
        <p>A planner event stores the host, title, time, place, note, RSVP answers, agenda items, and tasks the host adds. Guests who have the code or link can open it when signed in. Capacity and plus-ones are stored so the host can plan the room. Linking a gift list only attaches a list the host already organizes.</p>
      </ProseSection>
      <ProseSection title="Festival looks">
        <p>Uphaar may apply a seasonal look from a festival calendar (for example Christmas or Diwali) and remember your choice of classic, light, or dark on the device. That preference is presentation only. It is not used to decide who can see your data.</p>
      </ProseSection>
      <ProseSection title="Photos">
        <p>A profile photo and a product photo that Uphaar keeps are copies on Uphaar. Location data is stripped before they are stored. When a shop sends no picture, the product keeps the link and waits for a photo you add.</p>
      </ProseSection>
      <ProseSection title="Who runs Uphaar">
        <p>
          Uphaar is operated at{" "}
          <a href="https://uphaar.app" className="underline underline-offset-4">
            uphaar.app
          </a>
          . Questions about privacy:{" "}
          <a href="mailto:privacy@uphaar.app" className="underline underline-offset-4">
            privacy@uphaar.app
          </a>
          .
        </p>
        <p>Hosting and processors used to run the product include Vercel (app), Neon (database), Cloudinary (photos when configured), Firebase (Android distribution / Google sign-in), and Razorpay only if payments mode is switched to merchant Checkout.</p>
      </ProseSection>
      <ProseSection title="Sessions and cookies">
        <p>Signed-in browsing uses httpOnly cookies for a short-lived access token and a longer refresh token. The phone app can use the same tokens as a Bearer header instead. There is no advertising cookie.</p>
      </ProseSection>
      <ProseSection title="Deleting your account">
        <p>
          You can remove your account at{" "}
          <Link href="/account/delete" className="underline underline-offset-4">
            /account/delete
          </Link>
          . That deletes your profile, sessions, shelf, and events you organized. If you cannot sign in, email privacy@uphaar.app from the account address.
        </p>
      </ProseSection>
      <ProseSection title="What Uphaar does not do">
        <p>Uphaar does not sell your page, your list, or your email. Search when you link a person returns a name and a handle, not an email. There is no public catalog of products for strangers to browse. Uphaar does not pay out Shagun or chip-ins to a bank account in this product.</p>
        <p>
          The rules for using the product are in the <Link href="/terms" className="underline underline-offset-4">terms</Link>.
          Common questions are in the <Link href="/faq" className="underline underline-offset-4">FAQ</Link>.
        </p>
      </ProseSection>
    </ProsePage>
  );
}
