import { createAdminClient } from "@/lib/supabase/server";
import { isUUID } from "@/lib/utils";

export async function resolveUserIdFromIdentifier(identifier: string) {
  if (isUUID(identifier)) return identifier;
  if (!identifier.includes("@")) return null;

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  const admin = createAdminClient();
  const normalizedEmail = identifier.toLowerCase();
  let page = 1;

  while (page <= 25) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      throw new Error(`Nu pot lista utilizatorii auth: ${error.message}`);
    }

    const found = data.users.find((user) => user.email?.toLowerCase() === normalizedEmail);
    if (found?.id) {
      return found.id;
    }

    if (!data.users.length || data.users.length < 200) break;
    page += 1;
  }

  return null;
}
