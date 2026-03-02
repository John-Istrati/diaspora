"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { likeBlogPostAction } from "@/app/actions/blog";
import { Button } from "@/components/ui/button";

export function BlogLikeButton({ postId, likes }: { postId: number; likes: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      className="h-8 px-3"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const formData = new FormData();
          formData.set("post_id", String(postId));
          const result = await likeBlogPostAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      Like ({likes})
    </Button>
  );
}
