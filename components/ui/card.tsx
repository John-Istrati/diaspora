import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "dh-glass rounded-2xl border border-white/70 p-4 md:p-5",
        "shadow-[0_18px_40px_-24px_rgba(15,23,42,0.55)]",
        className
      )}
      {...props}
    />
  );
}
