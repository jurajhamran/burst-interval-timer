import { Link } from "@tanstack/react-router";
import {
  LegalPage,
  LegalSection as Section,
} from "@/components/layout/LegalPage";

const REPOSITORY_URL = "https://github.com/jurajhamran/burst-interval-timer";

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="December 12, 2026">
      <Section title="The short version">
        <p>
          <strong className="font-medium text-fg">Burst is local-first.</strong>{" "}
          It works fully offline without an account. Your workouts, history and
          body details stay in your browser unless you choose to sign in with
          Google for cloud sync.
        </p>
        <p>
          There are no ads, analytics or tracking scripts, and your data is never
          sold.
        </p>
      </Section>

      <Section title="Data stored on this device">
        <p>Burst saves the following in your browser:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Workouts you create and their settings.</li>
          <li>
            Workout history: workout names, completion dates, durations and
            rounds.
          </li>
          <li>
            Profile details you enter, such as display name, height, gender,
            date of birth, fitness goal, target weight and preferred units.
          </li>
          <li>Daily weight entries.</li>
          <li>
            Lifetime training totals: number of sessions and planned training
            time.
          </li>
          <li>
            Preferences such as theme, sound, volume, vibration and the date of
            your last backup.
          </li>
          <li>
            Short-lived deletion markers so a deletion made on one device also
            applies to your other devices.
          </li>
          <li>
            If you sign in, a Firebase session so you stay signed in between
            visits.
          </li>
        </ul>
        <p>
          This data lives in your browser&apos;s local storage and IndexedDB.
          Clearing site data or uninstalling the app removes it.
        </p>
      </Section>

      <Section title="Optional Google sign-in">
        <p>
          If you choose to sign in, Google and Firebase Authentication handle the
          sign-in. Google shares basic profile information with Burst: your name,
          email address, profile photo and a unique user ID. Burst uses this only
          to show your account and to link your synced data.
        </p>
        <p>
          Google&apos;s own privacy policy applies to how Google processes your
          account.{" "}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noreferrer"
            className="text-brand underline underline-offset-2"
          >
            Read Google&apos;s privacy policy
          </a>
          .
        </p>
      </Section>

      <Section title="Cloud sync">
        <p>
          Cloud sync is optional and only runs while you are signed in. It
          uploads your workouts, workout history, profile and body details,
          weight entries, and lifetime training totals to Cloud Firestore, a
          Google Firebase service. It also stores deletion markers for up to 90
          days so deletions reach your other devices.
        </p>
        <p>
          Your data is stored under your unique user ID. Firestore security rules
          only allow that signed-in account to read or write it, and traffic is
          encrypted in transit. The data is used solely to back up and sync your
          app across devices.
        </p>
        <p>
          Google Firebase processes this data on our behalf as infrastructure
          provider. It is not sold, rented or used for advertising.
        </p>
      </Section>

      <Section title="What Burst does not do">
        <p>
          Burst does not use analytics, advertising networks, tracking pixels or
          social plugins. It does not request access to your contacts, location,
          camera, microphone or health platform data.
        </p>
        <p>
          Data is only shared with the providers needed to run the service
          (Google Firebase for sign-in and optional sync), or where required by
          law.
        </p>
      </Section>

      <Section title="Your choices">
        <p>
          You can use Burst entirely without an account. Signing out stops cloud
          sync and leaves your local data in place.
        </p>
        <p>
          You can delete individual workouts, history entries and weight entries
          in the app, or export a JSON backup from Settings. Clearing your
          browser&apos;s site data removes the local copy.
        </p>
        <p>
          While signed in, you can delete your account from Profile → Delete
          account. This removes your Firebase sign-in and all synced data
          (workouts, history, profile details, weight entries, lifetime totals
          and deletion markers) from Firestore. Data saved on this device stays;
          clear site data to remove it too.
        </p>
      </Section>

      <Section title="Changes and contact">
        <p>
          If this policy changes, the updated version will appear on this page
          with a new date. Questions about privacy can be raised in the{" "}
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
            to="/terms"
            className="text-brand underline underline-offset-2"
          >
            Terms of Service
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
