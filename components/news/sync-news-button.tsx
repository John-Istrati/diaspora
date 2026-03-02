"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { syncNewsNowAction } from "@/app/actions/news";
import { Button } from "@/components/ui/button";

export function SyncNewsButton({ className }: { className?: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      className={className}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await syncNewsNowAction();
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      {isPending ? "Se sincronizează..." : "Sincronizează noutăți acum"}
    </Button>
  );
}
