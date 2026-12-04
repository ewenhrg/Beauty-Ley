import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { recentStats } from "@/server/admin";
import { cancelBooking, createBooking } from "@/server/booking";
import { DAY, NAILS, at, client, freezeTime, resetBookings, setupSalon } from "./fixture";

beforeAll(async () => {
  freezeTime();
  await setupSalon();
});
beforeEach(resetBookings);
afterAll(() => {
  vi.useRealTimers();
});

describe("dashboard: last 30 days", () => {
  it("counts bookings, revenue, cancellations and top services", async () => {
    await createBooking({ serviceId: NAILS, startAt: at(DAY, "10:00"), price: 1100, customer: client() });
    await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "11:00"),
      price: 1100,
      source: "admin",
      staffId: "stf-b",
      customer: client({ phone: "+20 100 000 0002" }),
    });
    const { appointment } = await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "12:00"),
      price: 1100,
      customer: client({ phone: "+20 100 000 0003" }),
    });
    await cancelBooking({ appointment, by: "salon" });

    // The day booked is tomorrow: look at the 30 days ending then.
    freezeTime(new Date(at(DAY, "20:00")));
    try {
      const stats = await recentStats(new Date());
      expect(stats).toMatchObject({ bookings: 2, revenue: 2200, cancelled: 1, cancelRate: 33, onlineShare: 50 });
      expect(stats.topServices[0]).toEqual({ name: "Manucure simple", count: 2 });
      expect(stats.newCustomers).toBe(3);
    } finally {
      freezeTime();
    }
  });
});
