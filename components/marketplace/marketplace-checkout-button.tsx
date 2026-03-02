"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { requestMarketplaceCheckoutAction } from "@/app/actions/marketplace";
import { Button } from "@/components/ui/button";

export function MarketplaceCheckoutButton({ listingId }: { listingId: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const formData = new FormData();
          formData.set("listing_id", String(listingId));
          const result = await requestMarketplaceCheckoutAction(formData);

          if (!result.ok) {
            toast.error(result.message);
            return;
          }

          toast.success("Redirecționare către Stripe...");
          if (result.checkoutUrl) {
            window.location.href = result.checkoutUrl;
          }
        })
      }
    >
      {isPending ? "Se inițiază checkout..." : "Publică (taxă 5 EUR)"}
    </Button>
  );
}
