import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getSlots } from "@/server/availability";
import {
  cancelBooking,
  createBooking,
  describeAppointment,
  groupOf,
  rescheduleBooking,
} from "@/server/booking";
import { getStore } from "@/server/db";
import { toAppointmentDto } from "@/server/presenters";
import { DAY, HAIR, NAILS, at, client, freezeTime, resetBookings, setupSalon } from "./fixture";

beforeAll(async () => {
  freezeTime();
  await setupSalon();
});
beforeEach(resetBookings);
afterAll(() => {
  vi.useRealTimers();
});

const bookGroup = (size: number, time = "10:00", extra: Partial<Parameters<typeof createBooking>[0]> = {}) =>
  createBooking({
    serviceId: NAILS,
    startAt: at(DAY, time),
    price: 1100,
    partySize: size,
    customer: client(),
    ...extra,
  });

describe("group bookings: one appointment per person", () => {
  it("books each person with a different teammate at the same time", async () => {
    const { appointments } = await bookGroup(2);
    expect(appointments).toHaveLength(2);
    expect(new Set(appointments.map((row) => row.staff_id)).size).toBe(2);
    expect(appointments.every((row) => row.start_at === at(DAY, "10:00"))).toBe(true);
    expect(appointments.every((row) => row.price === 1100)).toBe(true);
    expect(await groupOf(appointments[1])).toHaveLength(2);
  });

  it("refuses a group larger than the free team and writes nothing", async () => {
    await expect(bookGroup(3)).rejects.toMatchObject({ code: "SLOT_TAKEN" });
    expect(await getStore().select("appointments")).toEqual([]);
    expect(await getStore().select("customers")).toEqual([]);
  });

  it("refuses a group when the client picked one hairdresser", async () => {
    await expect(
      bookGroup(2, "10:00", { serviceId: HAIR, staffId: "stf-a" }),
    ).rejects.toMatchObject({ code: "SLOT_TAKEN" });
  });

  it("only offers slots with one free teammate per person", async () => {
    await createBooking({ serviceId: NAILS, startAt: at(DAY, "10:00"), customer: client({ phone: "+20 100 000 0009" }) });
    const forOne = await getSlots(NAILS, DAY, undefined, new Date(), { audience: "public" });
    const forTwo = await getSlots(NAILS, DAY, undefined, new Date(), { audience: "public", partySize: 2 });
    expect(forOne.slots.some((slot) => slot.startAt === at(DAY, "10:00"))).toBe(true);
    expect(forTwo.slots.some((slot) => slot.startAt === at(DAY, "10:00"))).toBe(false);
    expect(forTwo.slots.some((slot) => slot.startAt === at(DAY, "11:00"))).toBe(true);
  });

  it("shows the client the whole group's price and size", async () => {
    const { appointment } = await bookGroup(2);
    const described = await describeAppointment(appointment);
    const dto = toAppointmentDto({
      appointment,
      service: described.service!,
      staff: described.staff!,
      customer: described.customer!,
      settings: described.settings,
      group: described.group,
      groupStaff: described.groupStaff,
    });
    expect(dto.partySize).toBe(2);
    expect(dto.price).toBe(2200);
    expect(dto.staffName.split(" & ").sort()).toEqual(["Alia", "Bassma"]);
  });
});

describe("managing a group", () => {
  it("cancels the whole group from the client's link", async () => {
    const { appointment } = await bookGroup(2);
    await cancelBooking({ appointment, by: "customer", wholeGroup: true });
    const rows = await getStore().select("appointments");
    expect(rows.every((row) => row.status === "CANCELLED")).toBe(true);
  });

  it("lets the team cancel one person and keep the other", async () => {
    const { appointments } = await bookGroup(2);
    await cancelBooking({ appointment: appointments[0], by: "salon" });
    const statuses = (await getStore().select("appointments")).map((row) => row.status).sort();
    expect(statuses).toEqual(["CANCELLED", "CONFIRMED"]);
  });

  it("moves the whole group and keeps each person's teammate", async () => {
    const { appointment, appointments } = await bookGroup(2);
    const before = new Map(appointments.map((row) => [row.id, row.staff_id]));
    await rescheduleBooking({ appointment, startAt: at(DAY, "15:00"), by: "customer" });
    const rows = await getStore().select("appointments");
    expect(rows.every((row) => row.start_at === at(DAY, "15:00"))).toBe(true);
    for (const row of rows) expect(row.staff_id).toBe(before.get(row.id));
  });

  it("moves a group into a time overlapping its own slot", async () => {
    const { appointment } = await bookGroup(2);
    await rescheduleBooking({ appointment, startAt: at(DAY, "10:30"), by: "customer" });
    const rows = await getStore().select("appointments");
    expect(rows.every((row) => row.start_at === at(DAY, "10:30"))).toBe(true);
  });

  it("refuses to move a group where not everyone fits", async () => {
    const { appointment } = await bookGroup(2);
    await createBooking({
      serviceId: NAILS,
      startAt: at(DAY, "15:00"),
      customer: client({ phone: "+20 100 000 0009" }),
    });
    await expect(
      rescheduleBooking({ appointment, startAt: at(DAY, "15:00"), by: "customer" }),
    ).rejects.toMatchObject({ code: "SLOT_TAKEN" });
    const group = (await getStore().select("appointments")).filter(
      (row) => row.customer_id === appointment.customer_id,
    );
    expect(group.every((row) => row.start_at === at(DAY, "10:00"))).toBe(true);
  });
});
