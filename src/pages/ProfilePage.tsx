import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useHistoryStore } from "@/features/history/store";
import { TrainingSnapshot } from "@/features/history/components/TrainingSnapshot";
import { TrainingSection } from "@/features/history/components/TrainingSection";
import { ProfileHero } from "@/features/profile/components/ProfileHero";
import { BodySection } from "@/features/profile/components/BodySection";

export function ProfilePage() {
  useDocumentTitle("Profile");
  const entries = useHistoryStore((state) => state.entries);

  return (
    <PageContainer>
      <PageHeader title="Profile" />
      <div className="space-y-6 pb-6">
        <ProfileHero />
        <TrainingSnapshot entries={entries} />
        <BodySection />
        <TrainingSection entries={entries} />
      </div>
    </PageContainer>
  );
}
