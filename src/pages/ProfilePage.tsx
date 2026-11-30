import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useHistoryStore } from "@/features/history/store";
import { HistoryStats } from "@/features/history/components/HistoryStats";
import { HistoryList } from "@/features/history/components/HistoryList";
import { AccountCard } from "@/features/profile/components/AccountCard";
import { BodyDetailsCard } from "@/features/profile/components/BodyDetailsCard";
import { WeightCard } from "@/features/profile/components/WeightCard";

export function ProfilePage() {
  useDocumentTitle("Profile");
  const entries = useHistoryStore((state) => state.entries);

  return (
    <PageContainer>
      <PageHeader title="Profile" />
      <div className="space-y-6 pb-6">
        <AccountCard />
        <HistoryStats entries={entries} />
        <BodyDetailsCard />
        <WeightCard />
        <HistoryList />
      </div>
    </PageContainer>
  );
}
