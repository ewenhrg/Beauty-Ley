import { vi } from "vitest";
import { getStore } from "@/server/db";
import { ensureSeeded } from "@/server/repo/bootstrap";
import { wallToInstant } from "@/lib/time";

/** Monday 1 March 2027, 08:00 in Cairo (UTC+2, before summer time). */
export const NOW = new Date("2027-03-01T06:00:00.000Z");
export const TODAY = "2027-03-01";
/** Tuesday: open, both test staff work 10:00–20:00. */
export const DAY = "2027-03-02";
/** Friday: the seeded salon hours keep it closed. */
export const FRIDAY = "2027-03-05";

export const NAILS = "svc-manucure-simple"; // non-hair: the salon assigns staff
export const HAIR = "svc-brushing-court"; // hair: the client may pick a stylist
export const STAFF = ["stf-a", "stf-b"] as const;

/** Instant of a Cairo wall-clock time, e.g. at(DAY, "10:30"). */
export function at(dateKey: string, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return wallToInstant(dateKey, hours * 60 + minutes).toISOString();
}

export function freezeTime(now: Date = NOW) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
}

/** Seeds the catalogue once, then adds two staff and opens two services online. */
export async function setupSalon() {
  await ensureSeeded();
  const store = getStore();

  if (!(await store.select("staff", { eq: { id: STAFF[0] } })).length) {
    await store.insert(
      "staff",
      STAFF.map((id, index) => ({
        id,
        first_name: id === "stf-a" ? "Alia" : "Bassma",
        last_name: null,
        role: null,
        bio: null,
        photo: null,
        color: "#c08080",
        sort_order: index,
        active: true,
      })),
    );
    await store.insert(
      "staff_schedules",
      STAFF.flatMap((staffId) =>
        [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
          id: `sch-${staffId}-${weekday}`,
          staff_id: staffId,
          weekday,
          start_min: 10 * 60,
          end_min: 20 * 60,
        })),
      ),
    );
  }

  for (const id of [NAILS, HAIR]) {
    await store.update("services", id, {
      booking_channel: "online",
      online_weekdays: [],
      buffer_min: 0,
    });
  }
}

/** Empties everything a test can create, keeping catalogue and staff. */
export async function resetBookings() {
  const store = getStore();
  for (const table of [
    "appointments",
    "customers",
    "notifications",
    "staff_time_off",
    "business_closures",
  ] as const) {
    for (const row of await store.select(table)) {
      await store.remove(table, (row as { id: string }).id);
    }
  }
}

export function client(overrides: Partial<{
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  note: string | null;
}> = {}) {
  return {
    firstName: "Nadia",
    lastName: "Test",
    phone: "+20 100 000 0001",
    email: null,
    note: null,
    ...overrides,
  };
}
