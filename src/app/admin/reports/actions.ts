"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/store";
import {
  EXPENSE_CATEGORIES,
  isValidManilaDate,
  manilaToday,
  parsePesos,
} from "@/lib/finance";

const pages = {
  expense: "expenses",
  reverse_expense: "expenses",
  movement: "close",
  reverse_movement: "close",
  close: "close",
  transfer: "transfers",
  cost: "costs",
} as const;
export type Operation = keyof typeof pages;
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export async function saveFinance(op: Operation, key: string, form: FormData) {
  const { client } = await requireAdmin();
  const field = (name: string) => String(form.get(name) ?? "").trim();
  const day = field("day");
  const original = field("original");
  const reason = field("reason");
  if (
    !Object.hasOwn(pages, op) ||
    !uuid.test(key) ||
    (original && !uuid.test(original))
  )
    return "Refresh the page to start a new entry.";
  if (!isValidManilaDate(day) || (op !== "cost" && day > manilaToday()))
    return "Choose a valid Manila date. Only standard costs can be future dated.";
  if (
    reason.length > 220 ||
    ((original || op === "movement" || op === "expense") && reason.length < 2)
  )
    return "Enter a description or reason of 2 to 220 characters.";
  const payload: Record<string, string | number | boolean> = {
    day,
    reason,
    original,
  };
  if (op === "expense" || op === "movement" || op === "transfer") {
    const amount = parsePesos(field("amount"));
    if (!amount)
      return "Enter a positive peso amount with up to two decimal places.";
    payload.amount = amount;
  }
  if (op === "expense") {
    const category = field("category"),
      method = field("method"),
      order = field("order"),
      drawer = form.has("drawer");
    if (
      !EXPENSE_CATEGORIES.some((c) => c === category) ||
      !["cash", "transfer", "card", "other"].includes(method)
    )
      return "Check the category and payment method.";
    if (
      order &&
      (category === "overhead" || !/^DC-[A-Z0-9-]{1,29}$/i.test(order))
    )
      return "Check the order number. Leave it empty for overhead.";
    if (drawer && method !== "cash")
      return "Only cash expenses can be paid from the drawer.";
    Object.assign(payload, { category, order, drawer, method });
  } else if (op === "movement") {
    payload.direction = field("direction");
    if (!["in", "out"].includes(payload.direction))
      return "Choose cash in or out.";
  } else if (op === "close" || op === "cost") {
    for (const name of op === "close"
      ? ["opening", "counted"]
      : ["material", "wrap", "labor"]) {
      const value = parsePesos(field(name));
      if (value === null)
        return "Use nonnegative peso amounts with up to two decimal places.";
      payload[name] = value;
    }
    if (op === "cost") {
      const [type, target] = field("item").split(":");
      if (!["option", "variant"].includes(type) || !uuid.test(target))
        return "Choose a variant or option.";
      Object.assign(payload, { type, target });
    }
  } else if (op === "transfer") {
    const account = field("account"),
      reference = field("reference").toUpperCase();
    if (!account || account.length > 80 || !/^[A-Z0-9-]{4,80}$/.test(reference))
      return "Enter an account and a 4–80 character reference using letters, numbers or hyphens.";
    Object.assign(payload, { account, reference });
  } else if (!original) return "Choose the original entry to reverse.";
  const { error } = await client.rpc("post_finance", {
    operation_input: op,
    command_key_input: key,
    payload,
  });
  if (error) {
    if (error.message === "Linked order not found")
      return "Order number not found. Check the number on the receipt.";
    if (error.message.includes("already closed"))
      return "Already closed. Refresh to review the close and add a correction.";
    if (error.message.includes("cannot be reversed"))
      return "Choose a date on or after the original entry and check for an earlier reversal.";
    return "Unable to save. Check your entries and refresh to review recent changes before retrying.";
  }
  revalidatePath("/admin/reports");
  redirect(
    "/admin/reports?" +
      new URLSearchParams({ view: pages[op], date: day, saved: op }),
  );
}
