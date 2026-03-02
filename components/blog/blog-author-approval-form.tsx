"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { approveBlogAuthorAction, revokeBlogAuthorAction } from "@/app/actions/blog-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ApprovedAuthor = {
  user_id: string;
  approved_by: string | null;
  note: string | null;
  created_at: string;
  profile: { display_name: string | null } | null;
};

export function BlogAuthorApprovalForm({
  approvedAuthors,
  dark = false
}: {
  approvedAuthors: ApprovedAuthor[];
  dark?: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <div
      className={`space-y-3 rounded-xl border p-4 ${
        dark ? "border-orange-400/30 bg-slate-900/80 text-slate-100" : "border-slate-200 bg-white/80"
      }`}
    >
      <p className={`text-sm font-semibold ${dark ? "text-orange-300" : "text-slate-800"}`}>Aprobări autori blog</p>
      <form
        className="space-y-2"
        action={(formData) =>
          startTransition(async () => {
            const result = await approveBlogAuthorAction(formData);
            if (!result.ok) {
              toast.error(result.message);
              return;
            }
            toast.success(result.message);
          })
        }
      >
        <Input
          name="user_identifier"
          placeholder="UUID sau email utilizator"
          required
          className={dark ? "border-orange-300/30 bg-slate-950/60 text-slate-100" : ""}
        />
        <Input
          name="note"
          placeholder="Notă internă (opțional)"
          className={dark ? "border-orange-300/30 bg-slate-950/60 text-slate-100" : ""}
        />
        <Button
          disabled={isPending}
          className={dark ? "bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 hover:brightness-110" : ""}
        >
          {isPending ? "Se aprobă..." : "Aprobă autor"}
        </Button>
      </form>

      <div className="space-y-2">
        {approvedAuthors.map((author) => (
          <div
            key={author.user_id}
            className={`rounded-lg border p-2 text-xs ${
              dark ? "border-orange-300/20 bg-slate-950/50" : "border-slate-200 bg-white/80"
            }`}
          >
            <p className={`font-semibold ${dark ? "text-orange-200" : "text-slate-800"}`}>
              {author.profile?.display_name ?? "Utilizator"}
            </p>
            <p className={dark ? "text-slate-400" : "text-slate-500"}>{author.user_id}</p>
            {author.note ? <p className={dark ? "text-slate-300" : "text-slate-600"}>Notă: {author.note}</p> : null}
            <Button
              type="button"
              variant="outline"
              className={`mt-2 h-8 px-3 ${
                dark ? "border-orange-300/40 bg-slate-950/60 text-orange-200 hover:bg-orange-500/15" : ""
              }`}
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const fd = new FormData();
                  fd.set("user_id", author.user_id);
                  const result = await revokeBlogAuthorAction(fd);
                  if (!result.ok) {
                    toast.error(result.message);
                    return;
                  }
                  toast.success(result.message);
                })
              }
            >
              Retrage aprobare
            </Button>
          </div>
        ))}
        {!approvedAuthors.length ? (
          <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>
            Nu există autori aprobați pentru blog.
          </p>
        ) : null}
      </div>
    </div>
  );
}
