import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage, ProseSection } from "@/components/prose-page";

export const metadata: Metadata = { title: "FAQ — Uphaar" };

const questions = [
  {
    title: "What is a claim?",
    body: "A claim reserves a gift so nobody else buys it. It is not an order. Uphaar does not sell the product, take the payment for it, or talk to the shop. You buy it yourself, on the shop, from the link.",
  },
  {
    title: "Who sees that I claimed it?",
    body: "The person the list is for sees Taken, not your name. The person who made the list for them sees your name, so they can run the day. On a list you made for yourself, you do not see who claimed. A secret swap or a kitty hides the name from everyone.",
  },
  {
    title: "Do my friends need an account?",
    body: "They can open a list from the link. Claiming a gift, chipping in, sending Shagun, joining Secret Santa or an Event Planner RSVP, and keeping a page of their own need an account. The account is free.",
  },
  {
    title: "Who shows up on People?",
    body: "People you already share a list with. Someone else appears only if they turn on “Show my page to people I don’t share a list with.” A link to their page still works if you have it, and you can still find them by name when you make a list. Secret Santa membership alone does not put someone on People.",
  },
  {
    title: "Who sees my birthday?",
    body: "Uphaar stores the month and the day, never the year. It shows on your page. Uphaar does not send birthday reminders.",
  },
  {
    title: "Why did the photo not come through?",
    body: "Uphaar asks the shop page for its preview. When the shop sends one, the name, photo, and price fill in, and Uphaar keeps its own copy of the photo. Blinkit, Zepto, Swiggy Instamart, BigBasket, Flipkart, and Amazon usually refuse that request. The name still comes from the link. Add a photo if you have one. The link still opens the product.",
  },
  {
    title: "What is the fund?",
    body: "A chip-in toward one goal on a gift list. It stays unpaid until Razorpay confirms it. On a named pot, the person receiving sees who paid. On an anonymous pot, they do not.",
  },
  {
    title: "What is Shagun?",
    body: "An optional cash blessing on someone’s page when they turn Accept Shagun on and add a UPI id. Friends pick an amount (₹501, ₹1,101, ₹2,101, or another whole-rupee amount) and pay that UPI in GPay or PhonePe. Uphaar cannot see the bank transfer — the receiver (or list organizer) confirms when the money arrives, which updates the pot. Closing the envelope only stops new blessings; it does not move money. Named Shagun shows who sent what; anonymous shows only the total. Gift lists can offer “Or send Shagun” when it is on. (Razorpay Checkout into Uphaar is an optional server mode, off by default.)",
  },
  {
    title: "What is Secret Santa?",
    body: "A private gift swap. The organizer invites people with a code or link, draws pairs once, and each person only learns their own giftee. Pairs are not listed for anyone else until Reveal Day. Clues stay private to the Santa. The giftee’s wishlist is visible only to their Santa. Membership does not make anyone’s page show up in People.",
  },
  {
    title: "What is the Event Planner?",
    body: "A gathering with RSVP, capacity, agenda, and tasks. Guests can say going, maybe, or no, and add a few plus-ones when the host allows. The host can attach a gift list they already run. Out of festival season this is the centre button in the app; during a festival that season’s look and entry sit there instead.",
  },
  {
    title: "What are festival looks?",
    body: "When a festival is in season in India time, Uphaar can switch colours and the centre app button to match — Christmas, Diwali, and others in the festival calendar. You can keep classic, or pick light and dark for the phone and website. Looks do not change who can see your page, list, or payments.",
  },
  {
    title: "How do I delete my account?",
    body: "Sign in, open /account/delete, type DELETE, and confirm. That removes your page, sessions, and events you organized. If you cannot sign in, email privacy@uphaar.app from the account address.",
  },
];

export default function FaqPage() {
  return (
    <ProsePage
      kicker="FAQ"
      title="The short answers"
      lede="How a list, a claim, Shagun, Secret Santa, and the planner work. The rules in full are on the privacy note and the terms."
    >
      {questions.map((question) => (
        <ProseSection key={question.title} title={question.title}>
          <p>{question.body}</p>
        </ProseSection>
      ))}
      <p>
        <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>
        {" · "}
        <Link href="/terms" className="underline underline-offset-4">Terms</Link>
      </p>
    </ProsePage>
  );
}
