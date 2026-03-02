"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { uploadMarketplaceImageAction } from "@/app/actions/marketplace";
import { Button } from "@/components/ui/button";

export function MarketplaceImageUpload({ listingId }: { listingId: number }) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input ref={fileRef} type="file" accept="image/*" className="text-sm" />
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => {
          const file = fileRef.current?.files?.[0];
          if (!file) {
            toast.error("Alege o imagine înainte de upload.");
            return;
          }

          startTransition(async () => {
            const formData = new FormData();
            formData.set("listing_id", String(listingId));
            formData.set("file", file);
            const result = await uploadMarketplaceImageAction(formData);

            if (!result.ok) {
              toast.error(result.message);
              return;
            }

            toast.success("Imagine încărcată.");
            if (fileRef.current) {
              fileRef.current.value = "";
            }
          });
        }}
      >
        {isPending ? "Upload..." : "Adaugă imagine"}
      </Button>
    </div>
  );
}
