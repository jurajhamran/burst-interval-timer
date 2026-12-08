/* eslint-disable react-refresh/only-export-components */
import {
  createHashHistory,
  createRouter,
  createRootRoute,
  createRoute,
  Outlet,
  Navigate,
  redirect,
} from "@tanstack/react-router";
import { useThemeSync } from "@/features/theme/hooks/useThemeSync";
import { useAuthListener } from "@/features/auth/useAuthListener";
import { PWABadge } from "@/pwa/PWABadge";
import { HomePage } from "@/pages/HomePage";
import { ProfilePage } from "@/pages/ProfilePage";
import { MeasurementsPage } from "@/pages/MeasurementsPage";
import { AccountDetailsPage } from "@/pages/AccountDetailsPage";
import { EditorPage } from "@/pages/EditorPage";
import { ImportWorkoutPage } from "@/pages/ImportWorkoutPage";
import { RunPage } from "@/pages/RunPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { PrivacyPage } from "@/pages/PrivacyPage";
import { TermsPage } from "@/pages/TermsPage";
import { TabsLayout } from "@/components/layout/TabsLayout";

function RootComponent() {
  useThemeSync();
  useAuthListener();
  return (
    <>
      <Outlet />
      <PWABadge />
    </>
  );
}

const rootRoute = createRootRoute({ component: RootComponent });

const tabsRoute = createRoute({
  id: "tabs",
  getParentRoute: () => rootRoute,
  component: TabsLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/",
  component: HomePage,
});

const historyRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/history",
  beforeLoad: () => {
    throw redirect({ to: "/profile", replace: true });
  },
});

const profileRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/profile",
  component: ProfilePage,
});

const measurementsRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/profile/measurements",
  component: MeasurementsPage,
});

const accountDetailsRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/profile/details",
  component: AccountDetailsPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/settings",
  component: SettingsPage,
});

const privacyRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/privacy",
  component: PrivacyPage,
});

const termsRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/terms",
  component: TermsPage,
});

const newWorkoutRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/workout/new",
  component: EditorPage,
});

const editWorkoutRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/workout/$id",
  component: EditorPage,
});

const importWorkoutRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/import",
  validateSearch: (search: Record<string, unknown>) => ({
    d: typeof search.d === "string" ? search.d : "",
  }),
  component: ImportWorkoutPage,
});

const runRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/run/$id",
  component: RunPage,
});

const splatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "$",
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});

const routeTree = rootRoute.addChildren([
  tabsRoute.addChildren([
    indexRoute,
    historyRoute,
    profileRoute,
    measurementsRoute,
    accountDetailsRoute,
    settingsRoute,
    privacyRoute,
    termsRoute,
    newWorkoutRoute,
    editWorkoutRoute,
    importWorkoutRoute,
  ]),
  runRoute,
  splatRoute,
]);

const hashHistory = createHashHistory();

export const router = createRouter({
  routeTree,
  history: hashHistory,
  defaultNotFoundComponent: () => <Navigate to="/" replace />,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
