"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import type { ReportTargetType } from "@/types/db";
import { createReportAction } from "@/app/actions/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type ReportMenuProps = {
  targetType: ReportTargetType;
  targetId: string;
};

export function ReportMenu({ targetType, targetId }: ReportMenuProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocumentClick(event: MouseEvent) {
      if (!open) return;
      if (!containerRef.current) return;
      const target = event.target as Node;
      if (!containerRef.current.contains(target)) {
        setOpen(false);
      }
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onDocumentClick);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onDocumentClick);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        className="h-8 w-8 rounded-full p-0 text-base leading-none"
        aria-expanded={open}
        aria-label="Opțiuni comentariu"
        onClick={() => setOpen((current) => !current)}
      >
        •••
      </Button>

      {open ? (
        <div className="absolute right-0 top-10 z-20 w-[min(22rem,80vw)] rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-[0_20px_40px_-22px_rgba(15,23,42,0.6)] backdrop-blur">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
            Raportează comentariu
          </p>
          <form
            className="space-y-2"
            action={(formData) =>
              startTransition(async () => {
                const result = await createReportAction(formData);
                if (!result.ok) {
                  toast.error(result.message);
                  return;
                }
                toast.success(result.message);
                setOpen(false);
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
            <Button type="submit" variant="outline" disabled={isPending} className="w-full">
              {isPending ? "Se trimite..." : "Trimite raport"}
            </Button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
