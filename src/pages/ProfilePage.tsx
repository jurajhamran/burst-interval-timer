import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useHistoryStore } from "@/features/history/store";
import { useLifetimeStore } from "@/features/lifetime/store";
import { lifetimeTotals } from "@/features/lifetime/stats";
import { TrainingSnapshot } from "@/features/history/components/TrainingSnapshot";
import { TrainingSection } from "@/features/history/components/TrainingSection";
import { ProfileHero } from "@/features/profile/components/ProfileHero";
import { BodySection } from "@/features/profile/components/BodySection";

export function ProfilePage() {
  useDocumentTitle("Profile");
  const entries = useHistoryStore((state) => state.entries);
  const lifetimeDevices = useLifetimeStore((state) => state.devices);
  const lifetime = lifetimeTotals(lifetimeDevices);

  return (
    <PageContainer>
      <PageHeader title="Profile" />
      <div className="space-y-6 pb-6">
        <ProfileHero />
        <TrainingSnapshot entries={entries} lifetime={lifetime} />
        <BodySection />
        <TrainingSection entries={entries} />
      </div>
    </PageContainer>
  );
}
