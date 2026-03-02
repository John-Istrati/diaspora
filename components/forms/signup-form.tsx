"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { signUpAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SignupForm() {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-3"
      action={(formData) =>
        startTransition(async () => {
          const result = await signUpAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      <div>
        <label className="mb-1 block text-sm font-medium">Nume afișat</label>
        <Input name="display_name" required minLength={3} maxLength={40} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <Input name="email" type="email" required placeholder="you@example.com" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Parolă</label>
        <Input name="password" type="password" required minLength={6} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Recovery email (opțional)</label>
        <Input name="recovery_email" type="email" placeholder="backup@email.com" />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Recovery telefon (opțional)</label>
        <Input name="recovery_phone" placeholder="+49 123 456 789" maxLength={24} />
      </div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Se creează contul..." : "Creează cont"}
      </Button>
    </form>
  );
}
