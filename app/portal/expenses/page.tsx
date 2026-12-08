import { createServiceClient } from "@/lib/supabase-server";
import type { Expense } from "@/lib/supabase";
import ExpensesClient from "./ExpensesClient";

export default async function ExpensesPage() {
  const db = createServiceClient();
  const { data } = await db
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });

  return <ExpensesClient initialExpenses={(data ?? []) as Expense[]} />;
}
