import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "danger";
};

export function Button({ className, variant = "default", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition duration-200",
        "shadow-[0_8px_24px_-16px_rgba(15,23,42,0.6)]",
        "disabled:cursor-not-allowed disabled:opacity-60",
        variant === "default" &&
          "bg-gradient-to-r from-primary via-blue-700 to-ruby text-white hover:scale-[1.01] hover:brightness-105",
        variant === "outline" &&
          "border border-slate-300/80 bg-white/90 text-slate-700 hover:border-primary/40 hover:bg-white",
        variant === "danger" && "bg-ruby text-white hover:bg-red-700",
        className
      )}
      {...props}
    />
  );
}
