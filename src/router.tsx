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
import { EditorPage } from "@/pages/EditorPage";
import { RunPage } from "@/pages/RunPage";
import { SettingsPage } from "@/pages/SettingsPage";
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

const settingsRoute = createRoute({
  getParentRoute: () => tabsRoute,
  path: "/settings",
  component: SettingsPage,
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
    settingsRoute,
    newWorkoutRoute,
    editWorkoutRoute,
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
