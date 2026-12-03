import { UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { AuthUser } from "../types/types";
import { initials } from "../account";

export function ProfileAvatar({
  user,
  signedIn,
  className,
}: {
  user: AuthUser | null;
  signedIn: boolean;
  className?: string;
}) {
  return (
    <Avatar size="lg" className={cn("size-12", className)}>
      {signedIn && user?.photoURL ? (
        <AvatarImage src={user.photoURL} alt="" />
      ) : null}
      <AvatarFallback>
        {signedIn ? (
          initials(user?.displayName ?? null, user?.email ?? null)
        ) : (
          <UserRound className="size-5" />
        )}
      </AvatarFallback>
    </Avatar>
  );
}
