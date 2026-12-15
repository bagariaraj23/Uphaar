import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";

export const metadata: Metadata = { title: "Terms — Uphaar" };

export default function TermsPage() {
  return (
    <ProsePage
      kicker="Terms"
      title="The rules for using Uphaar"
      lede="15 December 2026. Creating an account means you agree to these rules."
    >
      <ProseSection title="What Uphaar is">
        <p>Uphaar lets you share what you want, reserve a gift so it is not bought twice, chip in toward a fund, send an optional cash blessing (Shagun), run a private Secret Santa, and plan a gathering with RSVPs. Uphaar is not a shop, not a courier, not a bank, and not a party to the purchase on a shop.</p>
      </ProseSection>
      <ProseSection title="Your page and your lists">
        <p>You are responsible for what you put on a page or a list: the words, the photo, and the links. A list link is enough for someone to read that list. Your handle is enough for someone to open your page. People you share a list with can see your page from People. Everyone else sees it there only if you opt in.</p>
      </ProseSection>
      <ProseSection title="A claim">
        <p>Claiming a gift reserves it on the list. It does not place an order, move money to a shop, or promise that the item is in stock. You buy it on the shop, at the shop’s price, on the shop’s terms. If the shop blocks a preview, you can still type the name, add a photo, and keep the link.</p>
      </ProseSection>
      <ProseSection title="A chip-in and Shagun">
        <p>Money toward a fund on a list, and Shagun on a person’s page, are contributions, not product purchases. In the default P2P mode they count after the organizer or receiver confirms a UPI credit — Uphaar does not verify the bank transfer. In Razorpay mode they count only after Razorpay confirms Checkout. Uphaar does not store your card. Shagun needs the receiver to opt in (and a UPI id in P2P mode). Closing an envelope stops new blessings; it is not a payout. You may not send Shagun to yourself.</p>
      </ProseSection>
      <ProseSection title="Secret Santa">
        <p>Organizers create an event, invite people, and draw once. You must not try to learn or publish other people’s pairs before Reveal Day. Clues and wishlist views follow the privacy rules of that event. Uphaar may lock joining after the draw.</p>
      </ProseSection>
      <ProseSection title="Event Planner">
        <p>Hosts set the gathering details and capacity. Guests RSVP honestly. You must not scrape codes or harass people who decline. Closing or editing an event is the host’s responsibility.</p>
      </ProseSection>
      <ProseSection title="Closing a list">
        <p>The person who made the list can close it. A closed list stays readable and stops taking new claims and new chip-ins. Closing Shagun works the same way for blessings on a page.</p>
      </ProseSection>
      <ProseSection title="Closing your account">
        <p>
          You may delete your account at any time from{" "}
          <Link href="/account/delete" className="underline underline-offset-4">
            /account/delete
          </Link>
          . Uphaar may suspend an account that abuses the product or other people.
        </p>
      </ProseSection>
      <ProseSection title="Liability">
        <p>Uphaar is provided as a coordination tool. Purchases, UPI transfers, and shop fulfilment happen outside Uphaar. To the extent allowed by law, Uphaar is not liable for shop stock, payment apps, or disputes between people using a list.</p>
      </ProseSection>
      <ProseSection title="These rules">
        <p>
          How data is shown is described in the <Link href="/privacy" className="underline underline-offset-4">privacy note</Link>.
          Short answers are in the <Link href="/faq" className="underline underline-offset-4">FAQ</Link>.
          These rules are governed by the laws of India. Contact{" "}
          <a href="mailto:hello@uphaar.app" className="underline underline-offset-4">
            hello@uphaar.app
          </a>
          . The date at the top is the version you are reading. Continuing to use Uphaar after a change means you accept the new version.
        </p>
      </ProseSection>
    </ProsePage>
  );
}
