"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { resendConfirmationAction, signInAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <form
      className="space-y-3"
      action={(formData) =>
        startTransition(async () => {
          const result = await signInAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
          router.push("/");
          router.refresh();
        })
      }
    >
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <Input name="email" type="email" required placeholder="you@example.com" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Parolă</label>
        <Input name="password" type="password" required minLength={6} />
      </div>
      <div className="flex justify-end">
        <Link href="/auth/recover" className="text-xs font-medium text-primary hover:underline">
          Ai uitat parola?
        </Link>
      </div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Se autentifică..." : "Intră în cont"}
      </Button>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={isPending}
        onClick={(event) => {
          const form = event.currentTarget.closest("form");
          const emailInput = form?.querySelector<HTMLInputElement>('input[name="email"]');
          const fd = new FormData();
          fd.set("email", emailInput?.value ?? "");
          startTransition(async () => {
            const result = await resendConfirmationAction(fd);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            toast.success(result.message);
          });
        }}
      >
        Retrimite email de confirmare
      </Button>
    </form>
  );
}
