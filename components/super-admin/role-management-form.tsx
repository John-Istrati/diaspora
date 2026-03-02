"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { updateUserRoleAction } from "@/app/actions/super-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function RoleManagementForm({ dark = false }: { dark?: boolean }) {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className={`space-y-3 rounded-xl border p-4 ${
        dark ? "border-orange-400/30 bg-slate-900/80 text-slate-100" : "border-slate-200 bg-white/80"
      }`}
      action={(formData) =>
        startTransition(async () => {
          const result = await updateUserRoleAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      <p className={`text-sm font-semibold ${dark ? "text-orange-300" : "text-slate-800"}`}>Role manager</p>
      <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>
        Introdu UUID user sau email auth. Schimbările afectează accesul la dashboard.
      </p>

      <Input
        name="user_identifier"
        placeholder="UUID sau email utilizator"
        required
        className={dark ? "border-orange-300/30 bg-slate-950/60 text-slate-100" : ""}
      />
      <Select
        name="role"
        defaultValue="admin"
        className={dark ? "border-orange-300/30 bg-slate-950/60 text-slate-100" : ""}
      >
        <option value="user">user</option>
        <option value="admin">admin</option>
        <option value="super_admin">super_admin</option>
      </Select>
      <Button
        disabled={isPending}
        className={dark ? "bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 hover:brightness-110" : ""}
      >
        {isPending ? "Se aplică..." : "Actualizează rol"}
      </Button>
    </form>
  );
}
