"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { requestPasswordRecoveryAction } from "@/app/actions/recovery";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PasswordRecoveryForm() {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-3"
      action={(formData) =>
        startTransition(async () => {
          const result = await requestPasswordRecoveryAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      <div>
        <label className="mb-1 block text-sm font-medium">Email sau telefon recovery</label>
        <Input
          name="identifier"
          required
          placeholder="ex: user@email.com sau +49 123 456 789"
          maxLength={160}
        />
      </div>
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Se trimite..." : "Trimite link resetare"}
      </Button>
    </form>
  );
}
