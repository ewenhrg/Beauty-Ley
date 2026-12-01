import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getSlots, resolveSlot } from "@/server/availability";
import { createBooking } from "@/server/booking";
import { createClosure, createTimeOff } from "@/server/repo/schedule";
import { DAY, FRIDAY, NAILS, STAFF, TODAY, at, client, freezeTime, resetBookings, setupSalon } from "./fixture";

beforeAll(async () => {
  freezeTime();
  await setupSalon();
});
beforeEach(resetBookings);
afterAll(() => {
  vi.useRealTimers();
});

const slotAt = async (time: string, date = DAY, durationMin?: number) =>
  (await getSlots(NAILS, date, undefined, new Date(), { durationMin, audience: "public" })).slots.find(
    (slot) => slot.startAt === at(date, time),
  );

describe("public slots", () => {
  it("lists every free teammate for a créneau", async () => {
    const slot = await slotAt("10:00");
    expect(slot?.staffIds.sort()).toEqual([...STAFF].sort());
  });

  it("keeps a créneau open while one teammate is free, then closes it", async () => {
    await createBooking({ serviceId: NAILS, startAt: at(DAY, "10:00"), customer: client() });
    expect((await slotAt("10:00"))?.staffIds).toHaveLength(1);

    await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "10:00"),
      customer: client({ phone: "+20 100 000 0002" }),
    });
    expect(await slotAt("10:00")).toBeUndefined();
  });

  it("respects the minimum notice on the same day", async () => {
    // Now is 08:00, salon opens at 10:00, notice is 60 min: 10:00 is fine.
    expect(await slotAt("10:00", TODAY)).toBeDefined();
    freezeTime(new Date(at(TODAY, "10:30")));
    try {
      expect(await slotAt("11:00", TODAY)).toBeUndefined();
      expect(await slotAt("11:30", TODAY)).toBeDefined();
    } finally {
      freezeTime();
    }
  });

  it("offers nothing on a closed weekday", async () => {
    const day = await getSlots(NAILS, FRIDAY, undefined, new Date(), { audience: "public" });
    expect(day.slots).toEqual([]);
    expect(day.reason).toBe("closed");
  });

  it("offers nothing during a salon closure", async () => {
    await createClosure({ id: "clo-test", start_date: DAY, end_date: DAY, label: "Fermé" });
    const day = await getSlots(NAILS, DAY, undefined, new Date(), { audience: "public" });
    expect(day.slots).toEqual([]);
  });

  it("drops a teammate who is on leave", async () => {
    await createTimeOff({
      id: "off-test",
      staff_id: "stf-a",
      start_at: at(DAY, "00:00"),
      end_at: at(DAY, "23:59"),
      reason: null,
    });
    expect((await slotAt("10:00"))?.staffIds).toEqual(["stf-b"]);
  });

  it("only fits a longer cart where it ends before closing", async () => {
    // Staff work until 20:00: a 90 min cart can start at 18:30, not 18:45.
    expect(await slotAt("18:30", DAY, 90)).toBeDefined();
    expect(await slotAt("18:45", DAY, 90)).toBeUndefined();
  });
});

describe("resolveSlot", () => {
  it("refuses a public booking for a service not opened online", async () => {
    const result = await resolveSlot("svc-couleur-court", at(DAY, "10:00"), undefined, new Date(), "public");
    expect(result).toEqual({ ok: false, reason: "service" });
  });

  it("refuses a time that is not on the slot grid", async () => {
    const result = await resolveSlot(NAILS, at(DAY, "10:07"), undefined, new Date(), "public");
    expect(result).toEqual({ ok: false, reason: "slot" });
  });
});
