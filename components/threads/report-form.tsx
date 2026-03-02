"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { ReportTargetType } from "@/types/db";
import { createReportAction } from "@/app/actions/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type ReportFormProps = {
  targetType: ReportTargetType;
  targetId: string;
};

export function ReportForm({ targetType, targetId }: ReportFormProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-2 rounded-lg border border-slate-200 p-3"
      action={(formData) =>
        startTransition(async () => {
          const result = await createReportAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <Select name="reason" defaultValue="spam">
        <option value="spam">Spam</option>
        <option value="abuz">Abuz / limbaj nepotrivit</option>
        <option value="dezinformare">Dezinformare</option>
        <option value="altul">Alt motiv</option>
      </Select>
      <Input name="details" placeholder="Detalii opționale" maxLength={300} />
      <Button type="submit" variant="outline" disabled={isPending}>
        {isPending ? "Se trimite..." : "Raportează"}
      </Button>
    </form>
  );
}
