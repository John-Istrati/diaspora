import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "w-full rounded-xl border border-slate-300/80 bg-white/85 px-3 py-2.5 text-sm text-slate-900 outline-none",
          "focus:border-primary/50 focus:ring-2 focus:ring-primary/15",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
