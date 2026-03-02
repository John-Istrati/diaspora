"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  banUserAction,
  closeReportAction,
  lockThreadAction,
  removeCommentAction,
  removeThreadAction,
  seedWelcomeThreadsAction,
  setAmbassadorAction,
  verifyUserAction
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CloseReportButton({ reportId }: { reportId: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const fd = new FormData();
          fd.set("report_id", String(reportId));
          const result = await closeReportAction(fd);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      Închide
    </Button>
  );
}

export function ThreadModerationButtons({ threadId }: { threadId: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const fd = new FormData();
            fd.set("thread_id", String(threadId));
            const result = await lockThreadAction(fd);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            toast.success(result.message);
          })
        }
      >
        Blochează
      </Button>
      <Button
        variant="danger"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const fd = new FormData();
            fd.set("thread_id", String(threadId));
            const result = await removeThreadAction(fd);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            toast.success(result.message);
          })
        }
      >
        Șterge
      </Button>
    </div>
  );
}

export function CommentRemoveButton({ commentId }: { commentId: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="danger"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const fd = new FormData();
          fd.set("comment_id", String(commentId));
          const result = await removeCommentAction(fd);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      Elimină comentariu
    </Button>
  );
}

export function UserModerationForm({ userId }: { userId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3">
      <p className="text-sm font-medium">Acțiuni utilizator</p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const fd = new FormData();
              fd.set("user_id", userId);
              const result = await verifyUserAction(fd);
              if (!result.ok) {
                toast.error(result.message);
                return;
              }
              toast.success(result.message);
            })
          }
        >
          Verifică
        </Button>
      </div>
      <form
        className="flex flex-wrap items-center gap-2"
        action={(formData) =>
          startTransition(async () => {
            formData.set("user_id", userId);
            const result = await banUserAction(formData);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            toast.success(result.message);
          })
        }
      >
        <Input name="reason" placeholder="Motiv ban" className="max-w-xs" />
        <Button variant="danger" disabled={isPending}>
          Banează
        </Button>
      </form>
    </div>
  );
}

export function AmbassadorForm() {
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-3"
      action={(formData) =>
        startTransition(async () => {
          const result = await setAmbassadorAction(formData);
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      <Input name="city_id" type="number" placeholder="City ID" className="w-32" required />
      <Input name="user_id" placeholder="User UUID" className="max-w-sm" required />
      <Button disabled={isPending}>Setează ambasador</Button>
    </form>
  );
}

export function SeedWelcomeThreadsButton({ className }: { className?: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      className={className}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await seedWelcomeThreadsAction();
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
    >
      {isPending ? "Se generează..." : "Generează Welcome Threads (toate orașele)"}
    </Button>
  );
}
