"use server";

import { createServiceClient } from "@/lib/supabase-server";
import type {
  Expense,
  Reminder,
  Contact,
  TodoList,
  TodoItem,
  CanvasObject,
  CanvasThread,
} from "@/lib/supabase";

// ─── Expenses ──────────────────────────────────────────────────────────────────

export async function fetchExpenses() {
  const db = createServiceClient();
  const { data, error } = await db
    .from("expenses")
    .select("*")
    .order("date", { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: data as Expense[], error: null };
}

export async function createExpense(payload: Omit<Expense, "id" | "created_at">) {
  const db = createServiceClient();
  const { error } = await db.from("expenses").insert(payload);
  if (error) return { error: error.message };
  return { error: null };
}

export async function updateExpense(id: string, payload: Partial<Expense>) {
  const db = createServiceClient();
  const { error } = await db.from("expenses").update(payload).eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteExpense(id: string) {
  const db = createServiceClient();
  const { error } = await db.from("expenses").delete().eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

// ─── Reminders ─────────────────────────────────────────────────────────────────

export async function fetchReminders() {
  const db = createServiceClient();
  const { data, error } = await db
    .from("reminders")
    .select("*")
    .order("remind_at", { ascending: true, nullsFirst: false });
  if (error) return { data: null, error: error.message };
  return { data: data as Reminder[], error: null };
}

export async function createReminder(payload: Omit<Reminder, "id" | "created_at">) {
  const db = createServiceClient();
  const { error } = await db.from("reminders").insert(payload);
  if (error) return { error: error.message };
  return { error: null };
}

export async function updateReminder(id: string, payload: Partial<Reminder>) {
  const db = createServiceClient();
  const { error } = await db.from("reminders").update(payload).eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteReminder(id: string) {
  const db = createServiceClient();
  const { error } = await db.from("reminders").delete().eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

// ─── Contacts ──────────────────────────────────────────────────────────────────

export async function fetchContacts() {
  const db = createServiceClient();
  const { data, error } = await db
    .from("contacts")
    .select("*")
    .order("priority", { ascending: false })
    .order("name");
  if (error) return { data: null, error: error.message };
  return { data: data as Contact[], error: null };
}

export async function createContact(payload: Omit<Contact, "id" | "created_at">) {
  const db = createServiceClient();
  const { error } = await db.from("contacts").insert(payload);
  if (error) return { error: error.message };
  return { error: null };
}

export async function updateContact(id: string, payload: Partial<Contact>) {
  const db = createServiceClient();
  const { error } = await db.from("contacts").update(payload).eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteContact(id: string) {
  const db = createServiceClient();
  const { error } = await db.from("contacts").delete().eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

// ─── Todo Lists ────────────────────────────────────────────────────────────────

export async function fetchTodoListsAndItems() {
  const db = createServiceClient();
  const [listsRes, itemsRes] = await Promise.all([
    db.from("todo_lists").select("*").order("position"),
    db.from("todo_items").select("*").order("position"),
  ]);
  if (listsRes.error || itemsRes.error)
    return { data: null, error: (listsRes.error ?? itemsRes.error)!.message };
  return {
    data: {
      lists: listsRes.data as TodoList[],
      items: itemsRes.data as TodoItem[],
    },
    error: null,
  };
}

export async function createTodoList(payload: { name: string; color: string; position: number }) {
  const db = createServiceClient();
  const { data, error } = await db.from("todo_lists").insert(payload).select().single();
  if (error) return { data: null, error: error.message };
  return { data: data as TodoList, error: null };
}

export async function updateTodoList(id: string, payload: Partial<TodoList>) {
  const db = createServiceClient();
  const { error } = await db.from("todo_lists").update(payload).eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteTodoList(id: string) {
  const db = createServiceClient();
  await db.from("todo_items").delete().eq("list_id", id);
  const { error } = await db.from("todo_lists").delete().eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function createTodoItem(payload: {
  list_id: string;
  text: string;
  completed: boolean;
  position: number;
  due_date: string | null;
}) {
  const db = createServiceClient();
  const { data, error } = await db.from("todo_items").insert(payload).select().single();
  if (error) return { data: null, error: error.message };
  return { data: data as TodoItem, error: null };
}

export async function updateTodoItem(id: string, payload: Partial<TodoItem>) {
  const db = createServiceClient();
  const { error } = await db.from("todo_items").update(payload).eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteTodoItem(id: string) {
  const db = createServiceClient();
  const { error } = await db.from("todo_items").delete().eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

// ─── Canvas ────────────────────────────────────────────────────────────────────

export async function fetchCanvasData(canvasType: "projects" | "ideas") {
  const db = createServiceClient();
  const [objRes, thrRes] = await Promise.all([
    db.from("canvas_objects").select("*").eq("canvas", canvasType).order("created_at"),
    db.from("canvas_threads").select("*").eq("canvas", canvasType),
  ]);
  if (objRes.error || thrRes.error)
    return { data: null, error: (objRes.error ?? thrRes.error)!.message };
  return {
    data: {
      objects: objRes.data as CanvasObject[],
      threads: thrRes.data as CanvasThread[],
    },
    error: null,
  };
}

export async function createCanvasObject(payload: Partial<CanvasObject>) {
  const db = createServiceClient();
  const { data, error } = await db.from("canvas_objects").insert(payload).select().single();
  if (error) return { data: null, error: error.message };
  return { data: data as CanvasObject, error: null };
}

export async function updateCanvasObject(id: string, patch: Partial<CanvasObject>) {
  const db = createServiceClient();
  const { error } = await db.from("canvas_objects").update(patch).eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function deleteCanvasObject(id: string) {
  const db = createServiceClient();
  await db.from("canvas_threads").delete().or(`from_object_id.eq.${id},to_object_id.eq.${id}`);
  const { error } = await db.from("canvas_objects").delete().eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function createCanvasThread(payload: {
  canvas: "projects" | "ideas";
  from_object_id: string;
  to_object_id: string;
  label: string | null;
}) {
  const db = createServiceClient();
  const { data, error } = await db.from("canvas_threads").insert(payload).select().single();
  if (error) return { data: null, error: error.message };
  return { data: data as CanvasThread, error: null };
}

export async function deleteCanvasThread(id: string) {
  const db = createServiceClient();
  const { error } = await db.from("canvas_threads").delete().eq("id", id);
  if (error) return { error: error.message };
  return { error: null };
}

export async function uploadCanvasImage(formData: FormData) {
  const db = createServiceClient();
  const file = formData.get("file") as File;
  if (!file) return { path: null, error: "No file provided" };
  const ext = file.name.split(".").pop();
  const path = `canvas-images/${Date.now()}.${ext}`;
  const { error } = await db.storage.from("canvas-images").upload(path, file);
  if (error) return { path: null, error: error.message };
  return { path, error: null };
}
