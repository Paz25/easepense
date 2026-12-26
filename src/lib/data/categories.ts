import type {
  Category,
  CategoryColor,
  CategoryIconName,
  CategoryInput,
  CategorySummary,
  CategoryType,
  ExpenseGroup,
} from "@/types/category";
import { createClient, isUuid } from "@/lib/supabase";

/** A `categories` row as Supabase returns it. */
export type CategoryRow = {
  id: string;
  type: CategoryType;
  name: string;
  icon: string;
  color: string;
  expense_group: string | null;
};

/** The columns `CategoryRow` needs; also used to join a transaction's category. */
export const CATEGORY_COLUMNS = "id, type, name, icon, color, expense_group";

/**
 * Database row → app type. Icon and colour are plain text in the database;
 * `CategoryIcon` draws a neutral circle for a key it doesn't know.
 */
export function toCategory(r: CategoryRow): Category {
  return {
    id: r.id,
    type: r.type,
    name: r.name,
    icon: r.icon as CategoryIconName,
    color: r.color as CategoryColor,
    group: (r.expense_group as ExpenseGroup | null) ?? undefined,
  };
}

/** App input → the columns the user may change (`type` is set on create only). */
function toRow(input: Omit<CategoryInput, "type">) {
  return {
    name: input.name,
    icon: input.icon,
    color: input.color,
    expense_group: input.group ?? null,
  };
}

/** All categories, both types, in the order they were added. */
export async function listCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select(CATEGORY_COLUMNS)
    .order("created_at")
    .order("id");
  if (error) throw error;
  return (data as CategoryRow[]).map(toCategory);
}

/**
 * Categories plus whether any transaction uses them, deleted ones included
 * (the foreign key refuses to delete those too).
 */
export async function listCategorySummaries(): Promise<CategorySummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    // `transactions(count)`: PostgREST counts the rows pointing at each one.
    .select(`${CATEGORY_COLUMNS}, transactions(count)`)
    .order("created_at")
    .order("id");
  if (error) throw error;
  return (
    data as (CategoryRow & { transactions: { count: number }[] })[]
  ).map((r) => ({
    ...toCategory(r),
    used: (r.transactions[0]?.count ?? 0) > 0,
  }));
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({ ...toRow(input), type: input.type })
    .select(CATEGORY_COLUMNS)
    .single();
  if (error) throw error;
  return toCategory(data as CategoryRow);
}

/**
 * Replaces the category's name, look and group; its type never changes
 * (transactions of that type point at it). `undefined` if it doesn't exist.
 */
export async function updateCategory(
  id: string,
  input: Omit<CategoryInput, "type">,
): Promise<Category | undefined> {
  if (!isUuid(id)) return undefined;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .update(toRow(input))
    .eq("id", id)
    .select(CATEGORY_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  return data ? toCategory(data as CategoryRow) : undefined;
}

/**
 * Hard delete. Callers check that no transaction uses it first (for the
 * friendly message); the foreign key refuses a used category anyway.
 */
export async function deleteCategory(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
}
