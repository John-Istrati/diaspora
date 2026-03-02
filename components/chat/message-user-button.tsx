"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { startConversationAction } from "@/app/actions/chat";
import { Button } from "@/components/ui/button";

export function MessageUserButton({ targetUserId }: { targetUserId: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const fd = new FormData();
          fd.set("target_user_id", targetUserId);
          const result = await startConversationAction(fd);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success("Conversație pregătită.");
          router.push(`/inbox?conversationId=${result.conversationId}`);
        })
      }
    >
      {isPending ? "Se deschide..." : "Mesaj"}
    </Button>
  );
}
