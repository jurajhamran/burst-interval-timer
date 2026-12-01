import { Outlet } from "@tanstack/react-router";
import { useSignInPrompt } from "@/features/profile/hooks/useSignInPrompt";
import { useVisualViewportHeight } from "@/hooks/useVisualViewportHeight";
import { AppNav } from "./AppNav";

export function TabsLayout() {
  useSignInPrompt();
  useVisualViewportHeight();

  return (
    <div
      className="flex flex-col"
      style={{ height: "var(--app-height, 100dvh)" }}
    >
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <Outlet />
      </main>
      <AppNav />
    </div>
  );
}
