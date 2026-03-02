"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { runSuperAdminAiAction } from "@/app/actions/super-admin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/utils";

type AiLog = {
  id: number;
  provider: string;
  model: string;
  user_message: string;
  assistant_message: string;
  created_at: string;
};

type AiAssistantPanelProps = {
  availableProviders: Array<"openai" | "anthropic">;
  initialLogs: AiLog[];
  dark?: boolean;
};

export function AiAssistantPanel({ availableProviders, initialLogs, dark = false }: AiAssistantPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [provider, setProvider] = useState<"openai" | "anthropic">(availableProviders[0] ?? "openai");
  const [message, setMessage] = useState("");
  const [logs, setLogs] = useState<AiLog[]>(initialLogs);

  const disabled = useMemo(() => !availableProviders.length, [availableProviders.length]);

  const onSubmit = () => {
    if (!message.trim()) {
      toast.error("Scrie întrebarea pentru asistent.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.set("provider", provider);
      formData.set("message", message);
      const result = await runSuperAdminAiAction(formData);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setMessage("");
      if (result.log) {
        setLogs((current) => [result.log, ...current].slice(0, 12));
      }
    });
  };

  return (
    <Card
      className={`space-y-4 ${
        dark ? "border-orange-400/30 bg-slate-900/80 text-slate-100 shadow-[0_30px_80px_-45px_rgba(251,146,60,0.75)]" : ""
      }`}
    >
      <div>
        <h2 className={`text-lg font-semibold ${dark ? "text-orange-300" : ""}`}>AI Ops Assistant (Super Admin)</h2>
        <p className={`text-sm ${dark ? "text-slate-300" : "text-slate-600"}`}>
          Asistent pentru diagnoză erori frontend/backend, management platformă și pași operaționali.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-[220px_1fr]">
        <Select
          value={provider}
          onChange={(event) => setProvider(event.target.value as "openai" | "anthropic")}
          disabled={disabled || isPending}
          className={dark ? "border-orange-300/35 bg-slate-950/60 text-slate-100" : ""}
        >
          {availableProviders.map((item) => (
            <option key={item} value={item}>
              {item === "openai" ? "ChatGPT (OpenAI)" : "Claude (Anthropic)"}
            </option>
          ))}
        </Select>
        <Textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          placeholder="Ex: Avem creștere la raportări spam + erori 500 pe /cities. Dă-mi plan de triere în pași."
          disabled={disabled || isPending}
          maxLength={3500}
          className={dark ? "border-orange-300/35 bg-slate-950/60 text-slate-100" : ""}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>
          Chei necesare în env: `OPENAI_API_KEY` și/sau `ANTHROPIC_API_KEY`
        </p>
        <Button
          onClick={onSubmit}
          disabled={disabled || isPending}
          className={dark ? "bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 hover:brightness-110" : ""}
        >
          {isPending ? "Generează..." : "Trimite la asistent"}
        </Button>
      </div>

      <div className="space-y-3">
        <p className={`text-sm font-semibold ${dark ? "text-orange-200" : "text-slate-800"}`}>Istoric recent</p>
        {logs.map((log) => (
          <div
            key={log.id}
            className={`rounded-xl border p-3 ${
              dark ? "border-orange-300/20 bg-slate-950/55" : "border-slate-200/90 bg-white/70"
            }`}
          >
            <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>
              {log.provider} • {log.model} • {formatDate(log.created_at)}
            </p>
            <p className={`mt-1 text-sm font-medium ${dark ? "text-orange-100" : "text-slate-800"}`}>
              Q: {log.user_message}
            </p>
            <p className={`mt-1 whitespace-pre-wrap text-sm ${dark ? "text-slate-200" : "text-slate-700"}`}>
              A: {log.assistant_message}
            </p>
          </div>
        ))}
        {!logs.length ? (
          <p className={`text-sm ${dark ? "text-slate-400" : "text-slate-500"}`}>
            Fără răspunsuri încă. Trimite primul prompt din dashboard-ul super admin.
          </p>
        ) : null}
      </div>
    </Card>
  );
}
