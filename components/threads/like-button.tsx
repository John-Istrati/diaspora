"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { likeThreadAction } from "@/app/actions/threads";
import { likeCommentAction } from "@/app/actions/comments";
import { Button } from "@/components/ui/button";

type LikeButtonProps =
  | { mode: "thread"; threadId: number }
  | { mode: "comment"; commentId: number; threadId: number };

export function LikeButton(props: LikeButtonProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      className="h-8 px-3"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const fd = new FormData();
          if (props.mode === "thread") {
            fd.set("thread_id", String(props.threadId));
            const result = await likeThreadAction(fd);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            toast.success(result.message);
            return;
          }

          fd.set("comment_id", String(props.commentId));
          fd.set("thread_id", String(props.threadId));
          const result = await likeCommentAction(fd);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      Like
    </Button>
  );
}
