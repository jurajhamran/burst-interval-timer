import { Outlet } from "@tanstack/react-router";
import { useSignInPrompt } from "@/features/profile/hooks/useSignInPrompt";
import { AppNav } from "./AppNav";

export function TabsLayout() {
  useSignInPrompt();
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex-1">
        <Outlet />
      </main>
      <AppNav />
    </div>
  );
}
