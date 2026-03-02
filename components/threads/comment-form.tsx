"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { createCommentAction } from "@/app/actions/comments";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type CommentFormProps = {
  threadId: number;
  parentCommentId?: number;
  compact?: boolean;
};

export function CommentForm({ threadId, parentCommentId, compact = false }: CommentFormProps) {
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      className="space-y-2"
      action={(formData) =>
        startTransition(async () => {
          const result = await createCommentAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          formRef.current?.reset();
          toast.success(result.message);
        })
      }
    >
      <input type="hidden" name="thread_id" value={threadId} />
      {parentCommentId ? <input type="hidden" name="parent_comment_id" value={parentCommentId} /> : null}
      <Textarea
        name="body"
        required
        rows={compact ? 2 : 4}
        maxLength={1500}
        placeholder={compact ? "Răspunde..." : "Adaugă un comentariu"}
      />
      <Button type="submit" disabled={isPending}>
        {isPending ? "Se trimite..." : "Trimite"}
      </Button>
    </form>
  );
}
