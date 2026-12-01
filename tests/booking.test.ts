import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { BookingError, cancelBooking, createBooking, rescheduleBooking } from "@/server/booking";
import { getStore } from "@/server/db";
import { DAY, HAIR, NAILS, NOW, at, client, freezeTime, resetBookings, setupSalon } from "./fixture";

beforeAll(async () => {
  freezeTime();
  await setupSalon();
});
beforeEach(resetBookings);
afterAll(() => {
  vi.useRealTimers();
});

const customers = () => getStore().select("customers");

async function expectCode(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toBeInstanceOf(BookingError);
  await promise.catch((error: BookingError) => expect(error.code).toBe(code));
}

describe("createBooking", () => {
  it("spreads parallel clients over free teammates, then refuses", async () => {
    const first = await createBooking({ serviceId: NAILS, startAt: at(DAY, "10:00"), customer: client() });
    const second = await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "10:00"),
      customer: client({ phone: "+20 100 000 0002" }),
    });
    expect(first.appointment.staff_id).not.toBe(second.appointment.staff_id);

    await expectCode(
      createBooking({
        serviceId: NAILS,
        startAt: at(DAY, "10:00"),
        customer: client({ phone: "+20 100 000 0003" }),
      }),
      "SLOT_TAKEN",
    );
  });

  it("never swaps a hairdresser the client chose", async () => {
    await createBooking({ serviceId: HAIR, staffId: "stf-a", startAt: at(DAY, "11:00"), customer: client() });
    await expectCode(
      createBooking({
        serviceId: HAIR,
        staffId: "stf-a",
        startAt: at(DAY, "11:00"),
        customer: client({ phone: "+20 100 000 0002" }),
      }),
      "SLOT_TAKEN",
    );
  });

  it("charges the cart duration", async () => {
    const { appointment } = await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "12:00"),
      durationMin: 90,
      customer: client(),
    });
    expect(appointment.duration_min).toBe(90);
    expect(appointment.end_at).toBe(at(DAY, "13:30"));
  });

  it("creates no client record when the slot is already gone", async () => {
    await createBooking({ serviceId: HAIR, staffId: "stf-a", startAt: at(DAY, "11:00"), customer: client() });
    const before = (await customers()).length;
    await expectCode(
      createBooking({
        serviceId: HAIR,
        staffId: "stf-a",
        startAt: at(DAY, "11:00"),
        customer: client({ firstName: "Late", phone: "+20 100 000 0009" }),
      }),
      "SLOT_TAKEN",
    );
    expect(await customers()).toHaveLength(before);
  });
});

describe("client records", () => {
  it("does not let a public booking rename a known client", async () => {
    await getStore().insert("customers", [
      {
        id: "cus-known",
        first_name: "Leila",
        last_name: "Real",
        phone: "+20 100 555 0001",
        email: "leila@example.com",
        notes: "VIP",
        created_at: NOW.toISOString(),
        updated_at: NOW.toISOString(),
      },
    ]);

    const spoof = await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "10:00"),
      customer: client({ firstName: "Mallory", lastName: "X", phone: "+201005550001" }),
    });
    expect(spoof.customer.id).not.toBe("cus-known");
    expect(spoof.customer.email).toBeNull();

    const genuine = await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "11:00"),
      customer: client({ firstName: "leila", lastName: "REAL", phone: "+20 100 555 0001", email: "leila@example.com" }),
    });
    expect(genuine.customer.id).toBe("cus-known");

    const known = (await customers()).find((row) => row.id === "cus-known");
    expect(known).toMatchObject({ first_name: "Leila", notes: "VIP" });
  });

  it("lets the team update a client from the admin", async () => {
    const { customer } = await createBooking({ serviceId: NAILS, startAt: at(DAY, "10:00"), customer: client() });
    const updated = await createBooking({
      serviceId: NAILS,
      staffId: "stf-b",
      startAt: at(DAY, "14:00"),
      source: "admin",
      customer: client({ firstName: "Nadia-Rose" }),
    });
    expect(updated.customer.id).toBe(customer.id);
    expect(updated.customer.first_name).toBe("Nadia-Rose");
  });
});

describe("customer reschedule and cancel", () => {
  it("keeps the booked cart duration and the same staff member", async () => {
    const { appointment } = await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "10:00"),
      durationMin: 90,
      customer: client(),
    });
    const moved = await rescheduleBooking({ appointment, startAt: at(DAY, "15:00"), by: "customer" });
    expect(moved.duration_min).toBe(90);
    expect(moved.end_at).toBe(at(DAY, "16:30"));
    expect(moved.staff_id).toBe(appointment.staff_id);
  });

  it("can shift into a time that overlaps its own current slot", async () => {
    const { appointment } = await createBooking({ serviceId: NAILS, startAt: at(DAY, "10:00"), customer: client() });
    // Block the other teammate so only the client's own booking is in the way.
    await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "10:00"),
      customer: client({ phone: "+20 100 000 0002" }),
    });
    const moved = await rescheduleBooking({ appointment, startAt: at(DAY, "10:30"), by: "customer" });
    expect(moved.start_at).toBe(at(DAY, "10:30"));
  });

  it("refuses an online change inside the cancellation window", async () => {
    const { appointment } = await createBooking({ serviceId: NAILS, startAt: at(DAY, "10:00"), customer: client() });
    freezeTime(new Date(at(DAY, "08:00"))); // 2 h before, window is 24 h
    try {
      await expectCode(
        rescheduleBooking({ appointment, startAt: at(DAY, "15:00"), by: "customer" }),
        "TOO_LATE",
      );
      await expectCode(cancelBooking({ appointment, by: "customer" }), "TOO_LATE");
    } finally {
      freezeTime();
    }
  });

  it("lets the salon cancel at any time", async () => {
    const { appointment } = await createBooking({ serviceId: NAILS, startAt: at(DAY, "10:00"), customer: client() });
    freezeTime(new Date(at(DAY, "09:00")));
    try {
      const cancelled = await cancelBooking({ appointment, by: "salon" });
      expect(cancelled.status).toBe("CANCELLED");
    } finally {
      freezeTime();
    }
  });
});
