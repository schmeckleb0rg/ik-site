import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!_client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key)
      throw new Error(
        "Supabase env vars not set. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local"
      );
    _client = createClient(url, key, {
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
      },
    });
  }
  return _client;
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getClient() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

// ─── Types ────────────────────────────────────────────────────────────────────

export type Expense = {
  id: string;
  date: string;
  category: string;
  description: string;
  vendor: string | null;
  amount: number;
  notes: string | null;
  created_at: string;
};

export type TodoList = {
  id: string;
  name: string;
  color: string;
  position: number;
  created_at: string;
};

export type TodoItem = {
  id: string;
  list_id: string;
  text: string;
  completed: boolean;
  position: number;
  due_date: string | null;
  created_at: string;
};

export type CanvasObjectType = "card" | "photo" | "note" | "list";

export type CanvasObject = {
  id: string;
  canvas: "projects" | "ideas";
  type: CanvasObjectType;
  title: string | null;
  body: string | null;
  storage_path: string | null;
  list_items: { text: string; done: boolean }[] | null;
  color: string | null;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  project_id: string | null;
  created_at: string;
};

export type CanvasThread = {
  id: string;
  canvas: "projects" | "ideas";
  from_object_id: string;
  to_object_id: string;
  label: string | null;
  created_at: string;
};

export type Contact = {
  id: string;
  name: string;
  title: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  priority: boolean;
  created_at: string;
};

export type Reminder = {
  id: string;
  title: string;
  body: string | null;
  remind_at: string | null;
  completed: boolean;
  created_at: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

export const EXPENSE_CATEGORIES = [
  "Administration",
  "Advertising",
  "Travel",
  "Meals",
  "Equipment",
  "Software",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
