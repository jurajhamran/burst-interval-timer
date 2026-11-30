import { Link, useLocation } from "@tanstack/react-router";
import { Dumbbell, Settings, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/features/auth/store";

const items = [
  { to: "/profile", label: "Profile", icon: UserRound, order: "order-1" },
  { to: "/", label: "Workouts", icon: Dumbbell, order: "order-2" },
  { to: "/settings", label: "Settings", icon: Settings, order: "order-3" },
] as const;

export function AppNav() {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const path = location.pathname;

  const isActive = (to: string) => {
    if (to === "/") return path === "/" || path.startsWith("/workout");
    return path === to;
  };

  return (
    <nav
      aria-label="Main"
      className="shrink-0 bg-surface pb-[env(safe-area-inset-bottom)] [@media(display-mode:standalone)]:pb-[calc(env(safe-area-inset-bottom)+2.5rem)] [@media(display-mode:standalone)]:pt-4"
    >
      <div className="mx-auto flex h-16 w-full max-w-md items-center justify-around px-5 md:max-w-2xl">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={`${item.order} min-h-14 flex flex-col items-center gap-1 rounded-xl px-4 py-2 text-xs font-medium`}
            >
              <span
                className={`rounded-full px-4 py-1 ${
                  active
                    ? "bg-brand text-on-accent"
                    : "bg-transparent text-muted-foreground"
                }`}
              >
                {item.to === "/profile" && user?.photoURL ? (
                  <Avatar size="sm" className="size-6">
                    <AvatarImage src={user.photoURL} alt="" />
                    <AvatarFallback>
                      <UserRound className="size-4" />
                    </AvatarFallback>
                  </Avatar>
                ) : (
                  <Icon className="size-6" />
                )}
              </span>
              <span className={active ? "text-fg" : "text-muted-foreground"}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
