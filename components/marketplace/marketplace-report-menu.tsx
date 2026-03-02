"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { createMarketplaceReportAction } from "@/app/actions/marketplace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function MarketplaceReportMenu({ listingId }: { listingId: number }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocumentClick(event: MouseEvent) {
      if (!open || !containerRef.current) return;
      const target = event.target as Node;
      if (!containerRef.current.contains(target)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        className="h-8 w-8 rounded-full p-0 text-base leading-none"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Raportează anunț"
      >
        •••
      </Button>

      {open ? (
        <div className="absolute right-0 top-10 z-20 w-[min(22rem,80vw)] rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-[0_20px_40px_-22px_rgba(15,23,42,0.6)] backdrop-blur">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Raportează anunț</p>
          <form
            className="space-y-2"
            action={(formData) =>
              startTransition(async () => {
                const result = await createMarketplaceReportAction(formData);
                if (!result.ok) {
                  toast.error(result.message);
                  return;
                }

                toast.success(result.message);
                setOpen(false);
              })
            }
          >
            <input type="hidden" name="listing_id" value={listingId} />
            <Select name="reason" defaultValue="Spam">
              <option value="Spam">Spam</option>
              <option value="Conținut înșelător">Conținut înșelător</option>
              <option value="Categorie greșită">Categorie greșită</option>
              <option value="Conținut interzis">Conținut interzis</option>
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
