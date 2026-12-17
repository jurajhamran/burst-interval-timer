import { Link } from "@tanstack/react-router";
import {
  LegalPage,
  LegalSection as Section,
} from "@/components/layout/LegalPage";

const REPOSITORY_URL = "https://github.com/jurajhamran/burst-interval-timer";

export function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="December 12, 2026">
      <Section title="Agreement">
        <p>
          These terms govern your use of Burst, a free Tabata and interval timer.
          By using Burst, you agree to them. If you do not agree, please do not
          use the app.
        </p>
      </Section>

      <Section title="What Burst is">
        <p>
          Burst helps you build and run workout timers and optionally keep a
          training history, body details and weight entries. It works offline
          without an account. Cloud sync is optional and requires Google sign-in.
        </p>
      </Section>

      <Section title="Not medical advice">
        <p>
          Burst is a timing and record-keeping tool, not medical, fitness or
          professional advice. Exercise carries risk. You are responsible for
          choosing suitable workouts and for exercising safely. Consult a
          qualified professional before starting a new training programme, and
          stop if you feel pain, dizzy or unwell.
        </p>
      </Section>

      <Section title="Your account">
        <p>
          You may use Burst without an account. If you sign in with Google, you
          are responsible for keeping access to that account secure and for
          activity performed through it. You must be legally able to agree to
          these terms in your country.
        </p>
        <p>
          You can delete your account at any time from Profile → Delete account.
        </p>
      </Section>

      <Section title="Your content">
        <p>
          You keep ownership of the workouts, history, profile details, weight
          entries and lifetime training totals you create. You give Burst
          permission to store and transmit that content only as needed to
          provide cloud sync and backups when you are signed in.
        </p>
        <p>
          You are responsible for the content you enter and for making sure it
          does not break any law or the rights of others.
        </p>
      </Section>

      <Section title="Acceptable use">
        <p>You agree not to:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>use Burst for anything unlawful or harmful;</li>
          <li>
            attempt to access another person&apos;s account or data, or bypass
            security rules;
          </li>
          <li>
            interfere with, overload or disrupt the app or the services it relies
            on;
          </li>
          <li>misuse the service in a way that harms other users or providers.</li>
        </ul>
      </Section>

      <Section title="Cloud sync and backups">
        <p>
          Cloud sync is provided as a convenience. It may be unavailable,
          delayed or interrupted, and no service can guarantee that data will
          never be lost. Export a backup from Settings if your data matters to
          you.
        </p>
        <p>
          Burst may change, suspend or discontinue cloud features. The offline
          app will continue to work with data stored on your device.
        </p>
      </Section>

      <Section title="Account deletion">
        <p>
          Deleting your account removes your Firebase sign-in and all workouts,
          history, profile details, weight entries, lifetime totals and deletion
          markers stored in Firestore. Your Google account itself is not
          deleted. Data saved on this device stays until you delete it or clear
          your browser&apos;s site data. Deletion cannot be undone.
        </p>
      </Section>

      <Section title="Availability and changes">
        <p>
          Burst is provided free of charge and may be updated, changed or
          withdrawn at any time. We do not guarantee uninterrupted or error-free
          operation. Features that depend on third-party services, such as Google
          sign-in and Firebase, are also subject to those providers&apos;
          availability.
        </p>
      </Section>

      <Section title="Disclaimer">
        <p>
          To the fullest extent permitted by law, Burst is provided
          &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties
          of any kind, whether express or implied, including fitness for a
          particular purpose, accuracy or non-infringement.
        </p>
        <p>
          Nothing in these terms limits rights that cannot be excluded or
          limited under applicable consumer law.
        </p>
      </Section>

      <Section title="Limitation of liability">
        <p>
          To the fullest extent permitted by law, Burst and its developer are not
          liable for indirect, incidental, special or consequential losses, loss
          of data, or injury arising from your use of the app or from following
          any workout. Where liability cannot be excluded, it is limited to the
          amount you paid to use Burst, which is zero.
        </p>
      </Section>

      <Section title="Changes and contact">
        <p>
          If these terms change, the updated version will appear on this page with
          a new date. Continuing to use Burst after a change means you accept the
          updated terms. Questions can be raised in the{" "}
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            className="text-brand underline underline-offset-2"
          >
            Burst repository
          </a>
          .
        </p>
        <p>
          See also the{" "}
          <Link
            to="/privacy"
            className="text-brand underline underline-offset-2"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
