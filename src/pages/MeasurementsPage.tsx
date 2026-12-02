import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { MeasurementsScreen } from "@/features/profile/components/MeasurementsScreen";

export function MeasurementsPage() {
  useDocumentTitle("Measurements");
  return <MeasurementsScreen />;
}
