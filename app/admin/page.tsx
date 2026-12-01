import { redirect } from "next/navigation";
import { createAuthClient } from "@/lib/supabase-auth";

export default async function AdminPage() {
  const supabase = await createAuthClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  redirect("/admin/dashboard");
}
