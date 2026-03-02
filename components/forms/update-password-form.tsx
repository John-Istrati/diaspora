"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  const onSubmit = () => {
    if (password.length < 6) {
      toast.error("Parola trebuie să aibă minimum 6 caractere.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Parolele nu coincid.");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Parola a fost actualizată.");
      router.push("/auth/login");
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-sm font-medium">Parolă nouă</label>
        <Input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={6}
          required
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Confirmă parola</label>
        <Input
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          minLength={6}
          required
        />
      </div>
      <Button type="button" className="w-full" disabled={isPending} onClick={onSubmit}>
        {isPending ? "Se actualizează..." : "Actualizează parola"}
      </Button>
    </div>
  );
}
