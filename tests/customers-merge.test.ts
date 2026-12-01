import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createBooking } from "@/server/booking";
import { getStore } from "@/server/db";
import { findDuplicates, getCustomer, mergeCustomers } from "@/server/repo/customers";
import { DAY, NAILS, NOW, at, client, freezeTime, resetBookings, setupSalon } from "./fixture";

beforeAll(async () => {
  freezeTime();
  await setupSalon();
});
beforeEach(resetBookings);
afterAll(() => {
  vi.useRealTimers();
});

async function addCustomer(id: string, fields: Partial<{ first_name: string; last_name: string; phone: string; email: string | null; notes: string | null }>) {
  await getStore().insert("customers", [
    {
      id,
      first_name: "Leila",
      last_name: "Real",
      phone: "+20 100 555 0001",
      email: null,
      notes: null,
      created_at: NOW.toISOString(),
      updated_at: NOW.toISOString(),
      ...fields,
    },
  ]);
}

describe("findDuplicates", () => {
  it("finds records with the same phone (any format) or the same email", async () => {
    await addCustomer("cus-a", { email: "leila@example.com" });
    await addCustomer("cus-b", { first_name: "Mallory", phone: "+201005550001" });
    await addCustomer("cus-c", { phone: "+20 199 999 9999", email: "LEILA@example.com" });
    await addCustomer("cus-d", { first_name: "Other", phone: "+20 188 888 8888" });
    const keep = (await getCustomer("cus-a"))!;
    const ids = (await findDuplicates(keep)).map((row) => row.id).sort();
    expect(ids).toEqual(["cus-b", "cus-c"]);
  });
});

describe("mergeCustomers", () => {
  it("moves appointments, keeps the kept name, fills email and joins notes", async () => {
    await addCustomer("cus-keep", { notes: "VIP" });
    const { appointment } = await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "10:00"),
      customer: client({ firstName: "Mallory", lastName: "X", phone: "+201005550001", email: "m@example.com" }),
    });
    const dropId = appointment.customer_id;
    expect(dropId).not.toBe("cus-keep");
    await getStore().update("customers", dropId, { notes: "Préfère le matin" });

    expect(await mergeCustomers("cus-keep", dropId)).toBe(1);

    const moved = (await getStore().select("appointments")).find((row) => row.id === appointment.id);
    expect(moved?.customer_id).toBe("cus-keep");
    expect(await getCustomer(dropId)).toBeNull();
    expect(await getCustomer("cus-keep")).toMatchObject({
      first_name: "Leila",
      last_name: "Real",
      email: "m@example.com",
      notes: "VIP\n\nPréfère le matin",
    });
  });

  it("keeps the kept email when both have one", async () => {
    await addCustomer("cus-keep", { email: "keep@example.com" });
    await addCustomer("cus-drop", { email: "drop@example.com" });
    await mergeCustomers("cus-keep", "cus-drop");
    expect((await getCustomer("cus-keep"))?.email).toBe("keep@example.com");
  });

  it("does nothing for the same record or a missing one", async () => {
    await addCustomer("cus-keep", {});
    expect(await mergeCustomers("cus-keep", "cus-keep")).toBeNull();
    expect(await mergeCustomers("cus-keep", "cus-missing")).toBeNull();
    expect(await getCustomer("cus-keep")).not.toBeNull();
  });
});
