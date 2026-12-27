import type { Section } from "@/components/prose-page";
import { Link } from "@/i18n/navigation";
import { BRAND } from "@/lib/brand";
import { operatorContact, operatorName } from "./operator";

// Every line here describes what the software does. When that changes, change this page too.
export const privacy: Section[] = [
  {
    title: "In short",
    body: (
      <ul>
        <li>You can play without telling us who you are.</li>
        <li>If you want to keep your cards, we ask for your email address and nothing else.</li>
        <li>No advertising, no tracking cookies, and we never sell your data.</li>
        <li>
          You can download or delete everything yourself, on <Link href="/account">your account page</Link>.
        </li>
      </ul>
    ),
  },
  {
    title: "Who is responsible",
    body: (
      <p>
        {BRAND.name} is run by {operatorName}. For questions about your data, write to {operatorContact}.
      </p>
    ),
  },
  {
    title: "What we keep, and why",
    body: (
      <ul>
        <li>
          <strong>Your email address,</strong> if you give it, so you can sign in. We send you codes to sign
          in and nothing else.
        </li>
        <li>
          <strong>That you said you are 16 or older,</strong> and when. We do not ask for your date of birth.
        </li>
        <li>
          <strong>What you do in the game:</strong> your packs, cards, swaps, answers and progress, and when
          they happened. Without these there is no game.
        </li>
        <li>
          <strong>Mistakes you report,</strong> so we can correct them.
        </li>
        <li>
          <strong>Technical records:</strong> the services that run the site keep short-lived logs with
          network addresses and browser types, to keep it working and safe. If a page breaks, your browser
          sends us the error and the page it was on, without anything about you.
        </li>
      </ul>
    ),
  },
  {
    title: "How we count visits",
    body: (
      <p>
        We count how often each page is opened, and how many players open packs, answer questions and come
        back. We do it in our own database, without cookies and without another company. The totals do not say
        who you are.
      </p>
    ),
  },
  {
    title: "Cookies",
    body: (
      <p>
        We set cookies only to keep you signed in, as a guest or with your email address. If you never open a
        pack or sign in, we set none.
      </p>
    ),
  },
  {
    title: "Who else handles your data",
    body: (
      <>
        <p>These companies run the site for us and may use the data only for that:</p>
        <ul>
          <li>Supabase keeps the database and the accounts, in Frankfurt, Germany.</li>
          <li>Vercel runs the website. Its servers for this site are in Frankfurt too.</li>
          {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && (
            <li>
              Cloudflare checks that you are a person when you start playing or sign in. For that it looks at
              technical details of your browser.
            </li>
          )}
        </ul>
        <p>Both are American companies, so some of their staff may be outside Europe.</p>
      </>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <ul>
        <li>With an email address: until you delete your account.</li>
        <li>As a guest: until 30 days have passed since you last opened a pack.</li>
        <li>Reports of mistakes stay after you leave, but no longer lead to you.</li>
        <li>Totals, such as the number of packs opened on a day, stay. They contain nothing about you.</li>
      </ul>
    ),
  },
  {
    title: "Your rights",
    body: (
      <p>
        You can see, take with you, correct or delete your data, and object to how we use it. Download and
        deletion are on <Link href="/account">your account page</Link> and work at once. For anything else,
        write to {operatorContact}. You can also complain to the data protection authority where you live.
      </p>
    ),
  },
  {
    title: "Age",
    body: (
      <p>{BRAND.name} is for people of 16 and older. If you are younger, please do not make an account.</p>
    ),
  },
  {
    title: "Changes",
    body: (
      <p>
        If we change something important here, we will say so on the site before it takes effect. Last changed
        in December 2026.
      </p>
    ),
  },
];
