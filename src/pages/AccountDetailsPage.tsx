import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { AccountDetailsScreen } from "@/features/profile/components/AccountDetailsScreen";

export function AccountDetailsPage() {
  useDocumentTitle("Account details");
  return <AccountDetailsScreen />;
}
