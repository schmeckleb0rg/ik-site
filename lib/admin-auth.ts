import { createAuthClient } from "./supabase-auth";

export async function requireAdmin() {
  const supabase = await createAuthClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (!user || error) {
    throw new Error("Unauthorized");
  }
  return user;
}
