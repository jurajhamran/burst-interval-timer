import { type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PageContainer } from "./PageContainer";
import { PageHeader } from "./PageHeader";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  useDocumentTitle(title);

  return (
    <PageContainer>
      <PageHeader
        title={title}
        left={
          <Link
            to="/settings"
            aria-label="Back to settings"
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-3 hover:text-fg"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
        }
      />

      <p className="text-sm text-muted-foreground">Last updated {updated}</p>

      <div className="mt-6 space-y-6 pb-6">{children}</div>
    </PageContainer>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h2>
      <div className="mt-2 space-y-3 rounded-2xl border border-line bg-surface-2 p-4 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}
