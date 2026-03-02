"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await signOutAction();
          if (result.ok) {
            toast.success("Ai ieșit din cont.");
            router.push("/");
            router.refresh();
          }
        })
      }
    >
      {isPending ? "Se procesează..." : "Ieșire"}
    </Button>
  );
}
