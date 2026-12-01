import { resolveSlot } from "./availability";
import { getStore, SupabaseError } from "./db";
import type { AppointmentRow, AppointmentStatus, CustomerRow } from "./db/types";
import { newId, newReference, newToken, safeEqual } from "./ids";
import { notifyAppointment, notifyStaff } from "./notifications";
import { planFor } from "./payments";
import {
  deleteAppointment,
  getAppointment,
  getAppointmentByReference,
  insertAppointment,
  listOverlapping,
  updateAppointment,
} from "./repo/appointments";
import { getService, getStaff, staffDisplayName } from "./repo/catalog";
import {
  deleteCustomer,
  findCustomersByPhone,
  getCustomer,
  upsertCustomer,
} from "./repo/customers";
import { getSettings } from "./repo/settings";
import { getSiteUrl } from "@/lib/site";

export type BookingErrorCode =
  | "SERVICE_UNAVAILABLE"
  | "SLOT_TAKEN"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "TOO_LATE"
  | "ALREADY_CANCELLED";

export class BookingError extends Error {
  constructor(
    readonly code: BookingErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BookingError";
  }
}

export type BookingInput = {
  serviceId: string;
  /** Undefined means "peu importe" — the engine picks an available member. */
  staffId?: string;
  startAt: string;
  /** Combined cart duration (one person). Defaults to the catalogue duration. */
  durationMin?: number;
  /** Price for one person (catalogue + extras). */
  price?: number;
  /** Group size: one appointment per person, each with its own teammate. */
  partySize?: number;
  customer: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string | null;
    note: string | null;
  };
  source?: "online" | "admin";
  /** Admin bookings may be created with a status other than the default. */
  status?: AppointmentStatus;
};

export function manageUrl(appointment: Pick<AppointmentRow, "reference" | "manage_token">) {
  return `${getSiteUrl()}/rendez-vous/${appointment.reference}?t=${appointment.manage_token}`;
}

async function isFree(staffId: string, startIso: string, endIso: string, ignoreIds: string[] = []) {
  const clashes = await listOverlapping(startIso, endIso, staffId);
  return !clashes.some((row) => !ignoreIds.includes(row.id));
}

/** Belt-and-braces overlap check run inside the write path. */
async function assertFree(staffId: string, startIso: string, endIso: string, ignoreId?: string) {
  if (!(await isFree(staffId, startIso, endIso, ignoreId ? [ignoreId] : []))) {
    throw new BookingError("SLOT_TAKEN", "Ce créneau vient d'être réservé.");
  }
}

function slotTakenMessage(partySize: number) {
  return partySize > 1
    ? `Il n'y a plus assez de place à cette heure pour ${partySize} personnes.`
    : "Ce créneau vient d'être réservé.";
}

/**
 * Appointments booked together for a group: same client, same start, written
 * by one call (same `created_at`). A single booking is a group of one.
 */
export async function groupOf(appointment: AppointmentRow): Promise<AppointmentRow[]> {
  const rows = await getStore().select("appointments", {
    eq: { customer_id: appointment.customer_id, start_at: appointment.start_at },
  });
  const group = rows.filter((row) => row.created_at === appointment.created_at);
  if (!group.some((row) => row.id === appointment.id)) group.unshift(appointment);
  return group.sort((a, b) => (a.id === appointment.id ? -1 : b.id === appointment.id ? 1 : 0));
}

function live(rows: AppointmentRow[]) {
  return rows.filter((row) => row.status !== "CANCELLED");
}

export async function createBooking(input: BookingInput) {
  const store = getStore();

  return store.transaction(async () => {
    const source = input.source ?? "online";
    const resolved = await resolveSlot(
      input.serviceId,
      input.startAt,
      input.staffId,
      new Date(),
      source === "admin" ? "internal" : "public",
      input.durationMin,
    );
    if (!resolved.ok) {
      throw resolved.reason === "service"
        ? new BookingError("SERVICE_UNAVAILABLE", "Cette prestation n'est plus disponible.")
        : new BookingError("SLOT_TAKEN", "Ce créneau vient d'être réservé.");
    }

    const { service, settings, staffIds, durationMin } = resolved;
    const startAt = new Date(input.startAt).toISOString();
    const endAt = new Date(
      Date.parse(startAt) + (durationMin + service.buffer_min) * 60_000,
    ).toISOString();

    // Pick the free teammates first: a slot that is already gone must not
    // leave a client record behind.
    const freeStaff: string[] = [];
    for (const staffId of staffIds) {
      if (await isFree(staffId, startAt, endAt)) freeStaff.push(staffId);
    }
    const partySize = Math.min(3, Math.max(1, Math.round(input.partySize ?? 1) || 1));
    if (freeStaff.length < partySize) {
      throw new BookingError("SLOT_TAKEN", slotTakenMessage(partySize));
    }

    const knownIds = new Set(
      (await findCustomersByPhone(input.customer.phone)).map((row) => row.id),
    );
    const customer = await upsertCustomer(
      {
        first_name: input.customer.firstName,
        last_name: input.customer.lastName,
        phone: input.customer.phone,
        email: input.customer.email,
      },
      { trusted: source === "admin" },
    );

    const chargedPrice =
      typeof input.price === "number" && Number.isFinite(input.price) && input.price > 0
        ? Math.round(input.price)
        : service.price;
    const plan = planFor(chargedPrice, settings);
    const status =
      input.status ?? (settings.auto_confirm || source === "admin" ? "CONFIRMED" : "PENDING");
    const nowIso = new Date().toISOString();

    // One appointment per person, each with a different free teammate. A race
    // lost on one person falls through to the next free teammate.
    const booked: AppointmentRow[] = [];
    for (const staffId of freeStaff) {
      if (booked.length === partySize) break;
      const row: AppointmentRow = {
        id: newId("apt"),
        reference: newReference(),
        manage_token: newToken(),
        customer_id: customer.id,
        staff_id: staffId,
        service_id: service.id,
        start_at: startAt,
        end_at: endAt,
        duration_min: durationMin,
        buffer_min: service.buffer_min,
        status,
        price: chargedPrice,
        customer_note: input.customer.note,
        admin_note: null,
        source,
        payment_status: plan.amountDue > 0 ? "PENDING" : "NONE",
        deposit_amount: plan.amountDue,
        created_at: nowIso,
        updated_at: nowIso,
        cancelled_at: null,
        cancelled_by: null,
      };

      try {
        booked.push(await insertAppointment(row));
      } catch (error) {
        if (error instanceof SupabaseError && error.isConflict) continue;
        throw error;
      }
    }

    if (booked.length === partySize) {
      return { appointment: booked[0], appointments: booked, customer };
    }

    // Not enough teammates left after a race: undo this call's writes.
    for (const row of booked) await deleteAppointment(row.id);
    if (!knownIds.has(customer.id)) await deleteCustomer(customer.id);

    throw new BookingError("SLOT_TAKEN", slotTakenMessage(partySize));
  });
}

/** Full payload used by the confirmation page and the client-facing view. */
export async function describeAppointment(appointment: AppointmentRow) {
  const [service, staff, customer, settings] = await Promise.all([
    getService(appointment.service_id),
    getStaff(appointment.staff_id),
    getCustomer(appointment.customer_id),
    getSettings(),
  ]);
  const group = await groupOf(appointment);
  // Who looks after each person of a group, for the client-facing views.
  const groupStaff: Record<string, string> = {};
  for (const staffId of new Set(group.map((row) => row.staff_id))) {
    const member = staffId === appointment.staff_id ? staff : await getStaff(staffId);
    if (member) groupStaff[staffId] = staffDisplayName(member);
  }
  return { appointment, service, staff, customer, settings, group, groupStaff };
}

async function notificationContext(appointment: AppointmentRow) {
  const { service, staff, customer, settings, group } = await describeAppointment(appointment);
  if (!service || !staff || !customer) return null;
  // A group gets one message: show what the whole group pays.
  const members = appointment.status === "CANCELLED" ? group : live(group);
  const price = members.reduce((sum, row) => sum + row.price, 0) || appointment.price;
  return {
    appointment: { ...appointment, price },
    customer,
    service,
    staff,
    manageUrl: manageUrl(appointment),
    cancellationWindowHours: settings.cancellation_window_hours,
  };
}

export async function sendAppointmentEmail(
  kind: "confirmation" | "reminder" | "reschedule" | "cancellation",
  appointment: AppointmentRow,
  options: { notifyAssignee?: boolean } = {},
) {
  const context = await notificationContext(appointment);
  if (!context) return null;
  const customer = await notifyAppointment(kind, context);
  if (options.notifyAssignee) {
    try {
      await notifyStaff(kind, context);
    } catch (error) {
      console.error("[staff-notify]", error);
    }
  }
  return customer;
}

export async function loadForCustomer(reference: string, token: string) {
  const appointment = await getAppointmentByReference(reference);
  if (!appointment) throw new BookingError("NOT_FOUND", "Rendez-vous introuvable.");
  if (!safeEqual(appointment.manage_token, token)) {
    throw new BookingError("FORBIDDEN", "Lien de gestion invalide.");
  }
  return appointment;
}

/**
 * Optional `reference` + `t` on the slot APIs: the manage page asks for slots
 * as if the client's own appointments (the whole group) were not there, and
 * with room for every person in it. A wrong token is refused.
 */
export async function movingGroup(params: URLSearchParams) {
  const reference = params.get("reference");
  const token = params.get("t");
  if (!reference || !token) return { ignoreAppointmentIds: [] as string[], partySize: 1 };
  const members = live(await groupOf(await loadForCustomer(reference, token)));
  return {
    ignoreAppointmentIds: members.map((row) => row.id),
    partySize: Math.max(1, members.length),
  };
}

export function cancellationDeadline(appointment: AppointmentRow, windowHours: number) {
  return new Date(Date.parse(appointment.start_at) - windowHours * 3_600_000);
}

export async function cancelBooking(options: {
  appointment: AppointmentRow;
  by: "customer" | "salon";
  now?: Date;
  /** The client's link cancels the whole group; the team cancels one person. */
  wholeGroup?: boolean;
}) {
  const { appointment, by, now = new Date(), wholeGroup = false } = options;
  if (appointment.status === "CANCELLED") {
    throw new BookingError("ALREADY_CANCELLED", "Ce rendez-vous est déjà annulé.");
  }

  if (by === "customer") {
    const settings = await getSettings();
    if (now > cancellationDeadline(appointment, settings.cancellation_window_hours)) {
      throw new BookingError(
        "TOO_LATE",
        `Le délai d'annulation en ligne (${settings.cancellation_window_hours} h avant) est dépassé. Contactez le studio.`,
      );
    }
  }

  const targets = wholeGroup ? live(await groupOf(appointment)) : [appointment];
  let updated: AppointmentRow | null = null;
  for (const row of targets) {
    const result = await updateAppointment(row.id, {
      status: "CANCELLED",
      cancelled_at: now.toISOString(),
      cancelled_by: by,
    });
    if (row.id === appointment.id) updated = result;
  }
  if (!updated) throw new BookingError("NOT_FOUND", "Rendez-vous introuvable.");
  await sendAppointmentEmail("cancellation", updated);
  return updated;
}

export async function rescheduleBooking(options: {
  appointment: AppointmentRow;
  startAt: string;
  staffId?: string;
  by: "customer" | "salon";
}) {
  const { appointment, startAt, staffId, by } = options;
  if (appointment.status === "CANCELLED") {
    throw new BookingError("ALREADY_CANCELLED", "Ce rendez-vous est annulé.");
  }
  if (by === "customer") {
    // Same online deadline as cancelling: past it, only the studio can move it.
    const settings = await getSettings();
    if (new Date() > cancellationDeadline(appointment, settings.cancellation_window_hours)) {
      throw new BookingError(
        "TOO_LATE",
        `Le délai de modification en ligne (${settings.cancellation_window_hours} h avant) est dépassé. Contactez le studio.`,
      );
    }
  }
  const store = getStore();

  return store.transaction(async () => {
    // A group moves together: every person keeps a teammate at the new time.
    const members = live(await groupOf(appointment));
    const memberIds = members.map((row) => row.id);
    const size = members.length;

    // Keep the booked length: a cart or extras run longer than the main service.
    const resolved = await resolveSlot(
      appointment.service_id,
      startAt,
      // The manage page shows this person's slots: stay with them unless told
      // otherwise. A group needs several teammates, so any of them will do.
      size > 1 ? undefined : (staffId ?? appointment.staff_id),
      new Date(),
      "internal",
      appointment.duration_min,
      memberIds,
      size,
    );
    if (!resolved.ok) {
      throw resolved.reason === "service"
        ? new BookingError("SERVICE_UNAVAILABLE", "Cette prestation n'est plus disponible.")
        : new BookingError("SLOT_TAKEN", slotTakenMessage(size));
    }

    const nextStart = new Date(startAt).toISOString();
    const nextEnd = new Date(
      Date.parse(nextStart) + (appointment.duration_min + appointment.buffer_min) * 60_000,
    ).toISOString();

    const free: string[] = [];
    for (const candidate of resolved.staffIds) {
      if (await isFree(candidate, nextStart, nextEnd, memberIds)) free.push(candidate);
    }
    // Each person keeps their teammate when that person is free, others fill in.
    const assignment = new Map<string, string>();
    const used = new Set<string>();
    for (const member of members) {
      if (free.includes(member.staff_id) && !used.has(member.staff_id)) {
        assignment.set(member.id, member.staff_id);
        used.add(member.staff_id);
      }
    }
    for (const member of members) {
      if (assignment.has(member.id)) continue;
      const spare = free.find((candidate) => !used.has(candidate));
      if (!spare) throw new BookingError("SLOT_TAKEN", slotTakenMessage(size));
      assignment.set(member.id, spare);
      used.add(spare);
    }

    const moved: AppointmentRow[] = [];
    try {
      for (const member of members) {
        const row = await updateAppointment(member.id, {
          staff_id: assignment.get(member.id),
          start_at: nextStart,
          end_at: nextEnd,
        });
        if (row) moved.push(member);
      }
    } catch (error) {
      // Put back whoever already moved, so the group never ends up split.
      for (const member of moved) {
        await updateAppointment(member.id, {
          staff_id: member.staff_id,
          start_at: member.start_at,
          end_at: member.end_at,
        });
      }
      if (error instanceof SupabaseError && error.isConflict) {
        throw new BookingError("SLOT_TAKEN", slotTakenMessage(size));
      }
      throw error;
    }

    const updated = await getAppointment(appointment.id);
    if (!updated) throw new BookingError("NOT_FOUND", "Rendez-vous introuvable.");
    if (by === "customer" || by === "salon") await sendAppointmentEmail("reschedule", updated);
    return updated;
  });
}

/**
 * Moves an appointment from the admin calendar. Unlike `rescheduleBooking`, the
 * staff member can change and the slot does not have to sit on the public grid —
 * but overlaps are still refused.
 */
export async function moveAppointment(options: {
  appointmentId: string;
  startAt: string;
  staffId?: string;
}) {
  const store = getStore();
  return store.transaction(async () => {
    const appointment = await getAppointment(options.appointmentId);
    if (!appointment) throw new BookingError("NOT_FOUND", "Rendez-vous introuvable.");

    const staffId = options.staffId ?? appointment.staff_id;
    const nextStart = new Date(options.startAt).toISOString();
    const nextEnd = new Date(
      Date.parse(nextStart) + (appointment.duration_min + appointment.buffer_min) * 60_000,
    ).toISOString();

    await assertFree(staffId, nextStart, nextEnd, appointment.id);

    const updated = await updateAppointment(appointment.id, {
      staff_id: staffId,
      start_at: nextStart,
      end_at: nextEnd,
    });
    if (!updated) throw new BookingError("NOT_FOUND", "Rendez-vous introuvable.");
    return updated;
  });
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus) {
  const appointment = await getAppointment(id);
  if (!appointment) throw new BookingError("NOT_FOUND", "Rendez-vous introuvable.");
  if (status === "CANCELLED") {
    return cancelBooking({ appointment, by: "salon" });
  }
  const updated = await updateAppointment(id, {
    status,
    cancelled_at: null,
    cancelled_by: null,
  });
  if (!updated) throw new BookingError("NOT_FOUND", "Rendez-vous introuvable.");
  return updated;
}

export function customerDisplayName(customer: Pick<CustomerRow, "first_name" | "last_name">) {
  return `${customer.first_name} ${customer.last_name}`.trim();
}

export { staffDisplayName };
