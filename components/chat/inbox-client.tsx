"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { sendMessageAction } from "@/app/actions/chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";

export type ConversationRow = {
  id: number;
  user_a: string;
  user_b: string;
  created_at: string;
  other_user: {
    id: string;
    display_name: string;
  } | null;
};

export type MessageRow = {
  id: number;
  conversation_id: number;
  sender_id: string;
  body: string;
  created_at: string;
};

type InboxClientProps = {
  meId: string;
  conversations: ConversationRow[];
  initialMessages: MessageRow[];
  initialConversationId?: number;
};

export function InboxClient({
  meId,
  conversations,
  initialMessages,
  initialConversationId
}: InboxClientProps) {
  const [activeConversationId, setActiveConversationId] = useState<number | null>(
    initialConversationId ?? conversations[0]?.id ?? null
  );
  const [messages, setMessages] = useState<MessageRow[]>(initialMessages);
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  useEffect(() => {
    setMessages([]);
  }, [activeConversationId]);

  useEffect(() => {
    if (!activeConversationId) return;

    const supabase = createClient();

    const load = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, conversation_id, sender_id, body, created_at")
        .eq("conversation_id", activeConversationId)
        .order("created_at", { ascending: true });

      if (error) {
        toast.error(error.message);
        return;
      }

      setMessages((data as MessageRow[]) ?? []);
    };

    void load();

    const channel = supabase
      .channel(`conversation-${activeConversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${activeConversationId}`
        },
        (payload) => {
          const newMessage = payload.new as MessageRow;
          setMessages((current) => {
            if (current.find((item) => item.id === newMessage.id)) return current;
            return [...current, newMessage];
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [activeConversationId]);

  const onSubmit = () => {
    if (!activeConversationId || !body.trim()) return;

    startTransition(async () => {
      const fd = new FormData();
      fd.set("conversation_id", String(activeConversationId));
      fd.set("body", body);
      const result = await sendMessageAction(fd);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setBody("");
    });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <aside className="rounded-xl border border-slate-200 bg-white p-3">
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Conversații</h2>
        <div className="space-y-2">
          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              className={`w-full rounded-lg border p-2 text-left text-sm ${
                conversation.id === activeConversationId
                  ? "border-primary bg-teal-50"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
              onClick={() => setActiveConversationId(conversation.id)}
            >
              <p className="font-medium">{conversation.other_user?.display_name ?? "Utilizator"}</p>
              <p className="text-xs text-slate-500">{formatDate(conversation.created_at)}</p>
            </button>
          ))}
          {!conversations.length && <p className="text-sm text-slate-500">Nu ai conversații încă.</p>}
        </div>
      </aside>

      <section className="flex min-h-[420px] flex-col rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-3 text-sm font-semibold">
          {activeConversation?.other_user?.display_name ?? "Selectează o conversație"}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                message.sender_id === meId ? "ml-auto bg-teal-600 text-white" : "bg-slate-100"
              }`}
            >
              <p>{message.body}</p>
              <p
                className={`mt-1 text-[10px] ${
                  message.sender_id === meId ? "text-teal-100" : "text-slate-500"
                }`}
              >
                {formatDate(message.created_at)}
              </p>
            </div>
          ))}
          {!messages.length && <p className="text-sm text-slate-500">Nu există mesaje.</p>}
        </div>

        <div className="flex gap-2 border-t border-slate-100 p-3">
          <Input
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Scrie un mesaj..."
            disabled={!activeConversationId}
            maxLength={1200}
          />
          <Button onClick={onSubmit} disabled={!activeConversationId || isPending || !body.trim()}>
            Trimite
          </Button>
        </div>
      </section>
    </div>
  );
}
