"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/server-helpers";
import { syncNewsSnippets } from "@/lib/news/sync";

export async function syncNewsNowAction() {
  await requireAdmin();

  try {
    const stats = await syncNewsSnippets();

    revalidatePath("/noutati");
    revalidatePath("/");

    return {
      ok: true,
      message: `Noutăți sincronizate: ${stats.upserted} snippeturi (${stats.sourceFailures} surse indisponibile).`
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Sincronizarea noutăților a eșuat."
    };
  }
}
