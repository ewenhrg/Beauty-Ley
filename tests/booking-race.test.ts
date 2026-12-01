import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SupabaseError } from "@/server/db/supabase-store";

// Simulates Postgres refusing every insert, as when another client grabs the
// créneau between our availability check and the write.
vi.mock("@/server/repo/appointments", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/repo/appointments")>()),
  insertAppointment: vi.fn(async () => {
    throw new SupabaseError("conflicting key value violates exclusion constraint", "23P01", 409);
  }),
}));

const { createBooking } = await import("@/server/booking");
const { getStore } = await import("@/server/db");
const { DAY, NAILS, at, client, freezeTime, setupSalon } = await import("./fixture");

beforeAll(async () => {
  freezeTime();
  await setupSalon();
});
afterAll(() => {
  vi.useRealTimers();
});

describe("createBooking when the database wins the race", () => {
  it("refuses the booking and leaves no new client record", async () => {
    await expect(
      createBooking({
        serviceId: NAILS,
        startAt: at(DAY, "10:00"),
        customer: client({ phone: "+20 100 777 0001" }),
      }),
    ).rejects.toMatchObject({ code: "SLOT_TAKEN" });
    expect(await getStore().select("customers")).toEqual([]);
  });

  it("keeps an existing client record untouched", async () => {
    await getStore().insert("customers", [
      {
        id: "cus-known",
        first_name: "Nadia",
        last_name: "Test",
        phone: "+20 100 777 0002",
        email: null,
        notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]);
    await expect(
      createBooking({
        serviceId: NAILS,
        startAt: at(DAY, "10:00"),
        customer: client({ phone: "+20 100 777 0002" }),
      }),
    ).rejects.toMatchObject({ code: "SLOT_TAKEN" });
    expect((await getStore().select("customers")).map((row) => row.id)).toEqual(["cus-known"]);
  });
});
