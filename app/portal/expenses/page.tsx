import { supabase } from "@/lib/supabase";
import type { Expense } from "@/lib/supabase";
import ExpensesClient from "./ExpensesClient";

export default async function ExpensesPage() {
  const { data } = await supabase
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });

  return <ExpensesClient initialExpenses={(data ?? []) as Expense[]} />;
}
