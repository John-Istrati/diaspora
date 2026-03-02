import { InboxClient, type ConversationRow, type MessageRow } from "@/components/chat/inbox-client";
import { hasSupabaseEnv } from "@/lib/env";
import { requireUser } from "@/lib/server-helpers";
import { createClient } from "@/lib/supabase/server";

type InboxPageProps = {
  searchParams: {
    conversationId?: string;
  };
};

type ConversationSelectRow = {
  id: number;
  user_a: string;
  user_b: string;
  created_at: string;
};

type ProfileLookupRow = {
  id: string;
  display_name: string;
};

export default async function InboxPage({ searchParams }: InboxPageProps) {
  if (!hasSupabaseEnv()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Inbox</h1>
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-600">
          Demo Mode: chat-ul realtime 1:1 este disponibil după conectarea Supabase.
        </div>
      </div>
    );
  }

  const user = await requireUser();
  const supabase = createClient();

  const { data: conversationsRaw } = await supabase
    .from("conversations")
    .select("id,user_a,user_b,created_at")
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
    .order("created_at", { ascending: false });

  const conversations = (conversationsRaw ?? []) as ConversationSelectRow[];
  const otherUserIds = [...new Set((conversations ?? []).map((item) => (item.user_a === user.id ? item.user_b : item.user_a)))];

  const { data: profileRows } = otherUserIds.length
    ? await supabase.from("profiles").select("id,display_name").in("id", otherUserIds)
    : { data: [] as ProfileLookupRow[] };

  const profileMap = new Map(((profileRows ?? []) as ProfileLookupRow[]).map((profile) => [profile.id, profile]));

  const normalizedConversations: ConversationRow[] = conversations.map((conversation) => {
    const otherUserId = conversation.user_a === user.id ? conversation.user_b : conversation.user_a;
    return {
      ...conversation,
      other_user: profileMap.get(otherUserId) ?? null
    };
  });

  const selectedConversationId = Number(
    searchParams.conversationId ?? normalizedConversations[0]?.id ?? 0
  );

  const { data: initialMessagesRaw } = selectedConversationId
    ? await supabase
        .from("messages")
        .select("id,conversation_id,sender_id,body,created_at")
        .eq("conversation_id", selectedConversationId)
        .order("created_at", { ascending: true })
    : { data: [] as MessageRow[] };

  const initialMessages = (initialMessagesRaw ?? []) as MessageRow[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Inbox</h1>
        <p className="text-sm text-slate-600">Conversații private 1:1 cu utilizatori din comunitate.</p>
      </div>

      <InboxClient
        meId={user.id}
        conversations={normalizedConversations}
        initialMessages={initialMessages}
        initialConversationId={selectedConversationId || undefined}
      />
    </div>
  );
}
