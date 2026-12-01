import { getStore } from "../db";
import type { CustomerRow } from "../db/types";
import { newId } from "../ids";
import { ensureSeeded } from "./bootstrap";

/** Digits only, so `+20 100 123 45 67` and `00201001234567` match the same client. */
export function normalisePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.replace(/^00/, "").replace(/^0(?=\d{9,})/, "");
}

export async function listCustomers() {
  await ensureSeeded();
  return getStore().select("customers", { order: { column: "created_at", ascending: false } });
}

export async function getCustomer(id: string) {
  await ensureSeeded();
  const rows = await getStore().select("customers", { eq: { id }, limit: 1 });
  return rows[0] ?? null;
}

/** Every record sharing this number, newest first. */
export async function findCustomersByPhone(phone: string) {
  const target = normalisePhone(phone);
  if (!target) return [];
  const customers = await listCustomers();
  return customers.filter((customer) => normalisePhone(customer.phone) === target);
}

export async function findCustomerByPhone(phone: string) {
  return (await findCustomersByPhone(phone))[0] ?? null;
}

type CustomerInput = {
  first_name: string;
  last_name: string;
  phone: string;
  email: string | null;
  notes?: string | null;
};

/**
 * Returns the existing client with the same phone number, refreshing their
 * details, or creates one. Internal notes are never overwritten from the
 * public booking form.
 */
export async function upsertCustomer(
  input: CustomerInput,
  options: { trusted?: boolean } = {},
) {
  const store = getStore();
  const now = new Date().toISOString();
  const matches = await findCustomersByPhone(input.phone);
  const existing = matches[0] ?? null;

  // A public booking only proves someone typed this phone number. It joins a
  // record with that number only when nothing would change or leak (same name,
  // no other email on file); otherwise it gets its own record, so it can neither
  // rename a client nor read back their details. The team (trusted) updates freely.
  if (!options.trusted) {
    const fold = (value: string) => value.trim().toLowerCase();
    const match = matches.find(
      (row) =>
        fold(row.first_name) === fold(input.first_name) &&
        fold(row.last_name) === fold(input.last_name) &&
        (!row.email || (input.email !== null && fold(row.email) === fold(input.email))),
    );
    if (match) {
      if (match.email || !input.email) return match;
      const patch: Partial<CustomerRow> = { email: input.email, updated_at: now };
      const updated = await store.update("customers", match.id, patch);
      return updated ?? { ...match, ...patch };
    }
  }

  if (existing && options.trusted) {
    const patch: Partial<CustomerRow> = {
      first_name: input.first_name,
      last_name: input.last_name,
      phone: input.phone,
      email: input.email ?? existing.email,
      updated_at: now,
    };
    if (input.notes !== undefined) patch.notes = input.notes;
    const updated = await store.update("customers", existing.id, patch);
    return updated ?? { ...existing, ...patch };
  }

  const row: CustomerRow = {
    id: newId("cus"),
    first_name: input.first_name,
    last_name: input.last_name,
    phone: input.phone,
    email: input.email,
    notes: input.notes ?? null,
    created_at: now,
    updated_at: now,
  };
  const [created] = await store.insert("customers", [row]);
  return created ?? row;
}

export async function updateCustomer(id: string, patch: Partial<CustomerRow>) {
  return getStore().update("customers", id, {
    ...patch,
    updated_at: new Date().toISOString(),
  });
}

export async function deleteCustomer(id: string) {
  await getStore().remove("customers", id);
}

/** Other records that look like the same person: same phone number or same email. */
export async function findDuplicates(customer: CustomerRow) {
  const phone = normalisePhone(customer.phone);
  const email = customer.email?.trim().toLowerCase() || null;
  const customers = await listCustomers();
  return customers.filter(
    (row) =>
      row.id !== customer.id &&
      ((phone && normalisePhone(row.phone) === phone) ||
        (email !== null && row.email?.trim().toLowerCase() === email)),
  );
}

/**
 * Folds `dropId` into `keepId`: its appointments move over, a missing email
 * and the internal notes are carried across, then the duplicate is deleted.
 * The kept record's name and phone never change. Returns how many
 * appointments moved, or null when either record is missing.
 */
export async function mergeCustomers(keepId: string, dropId: string) {
  if (keepId === dropId) return null;
  const store = getStore();
  const [keep, drop] = await Promise.all([getCustomer(keepId), getCustomer(dropId)]);
  if (!keep || !drop) return null;

  return store.transaction(async () => {
    // Appointments first: if a later step fails, no booking is left orphaned.
    const appointments = await store.select("appointments", { eq: { customer_id: drop.id } });
    for (const row of appointments) {
      await store.update("appointments", row.id, { customer_id: keep.id });
    }

    const notes = [keep.notes?.trim(), drop.notes?.trim()]
      .filter((note, index, all): note is string => Boolean(note) && all.indexOf(note) === index)
      .join("\n\n");
    await store.update("customers", keep.id, {
      email: keep.email ?? drop.email,
      notes: notes || null,
      updated_at: new Date().toISOString(),
    });
    await store.remove("customers", drop.id);
    return appointments.length;
  });
}

export async function searchCustomers(query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const digits = normalisePhone(needle);
  const customers = await listCustomers();
  return customers.filter((customer) => {
    const haystack = `${customer.first_name} ${customer.last_name} ${customer.email ?? ""}`.toLowerCase();
    if (haystack.includes(needle)) return true;
    return digits.length >= 3 && normalisePhone(customer.phone).includes(digits);
  });
}
