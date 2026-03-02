"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  approveMarketplaceListingAction,
  closeMarketplaceReportAction,
  expireMarketplaceListingsAction,
  rejectMarketplaceListingAction,
  removeMarketplaceListingAction
} from "@/app/actions/marketplace";
import { Button } from "@/components/ui/button";

export function ApproveMarketplaceButton({ listingId }: { listingId: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const formData = new FormData();
          formData.set("listing_id", String(listingId));
          const result = await approveMarketplaceListingAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      {isPending ? "Se aprobă..." : "Aprobă"}
    </Button>
  );
}

export function RejectMarketplaceForm({ listingId }: { listingId: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      action={(formData) =>
        startTransition(async () => {
          const result = await rejectMarketplaceListingAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      <input type="hidden" name="listing_id" value={listingId} />
      <input
        name="reason"
        required
        placeholder="Motiv respingere"
        className="w-64 rounded-xl border border-slate-300/80 bg-white/85 px-3 py-2 text-sm"
      />
      <Button variant="danger" type="submit" disabled={isPending}>
        {isPending ? "Se respinge..." : "Respinge + refund"}
      </Button>
    </form>
  );
}

export function RemoveMarketplaceButton({ listingId }: { listingId: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="danger"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const formData = new FormData();
          formData.set("listing_id", String(listingId));
          const result = await removeMarketplaceListingAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      {isPending ? "Se elimină..." : "Elimină"}
    </Button>
  );
}

export function CloseMarketplaceReportButton({ reportId }: { reportId: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const formData = new FormData();
          formData.set("report_id", String(reportId));
          const result = await closeMarketplaceReportAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      {isPending ? "Se închide..." : "Închide raport"}
    </Button>
  );
}

export function ExpireMarketplaceButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await expireMarketplaceListingsAction();
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      {isPending ? "Rulez expirare..." : "Rulează expirarea acum"}
    </Button>
  );
}
