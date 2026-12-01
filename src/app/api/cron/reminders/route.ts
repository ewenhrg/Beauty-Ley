import { sendAppointmentEmail } from "@/server/booking";
import { handler, jsonError, jsonOk } from "@/server/http";
import { safeEqual } from "@/server/ids";
import { hasReminderBeenSent } from "@/server/notifications";
import { listAppointments } from "@/server/repo/appointments";

export const dynamic = "force-dynamic";

/**
 * Sends the reminder for every upcoming appointment. `vercel.json` calls it
 * once a day at 06:00 UTC (08:00–09:00 in Cairo); Vercel adds the
 * `CRON_SECRET` bearer token itself when that variable is set.
 *
 * The 24 h window (2 h → 26 h ahead) tiles exactly with a daily run, so every
 * appointment is covered once, and the sent-once check makes an hourly
 * schedule safe too.
 */
export const GET = handler(async (request: Request) => {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return jsonError("NOT_CONFIGURED", "CRON_SECRET n'est pas configuré.", 503);
  }
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!provided || !safeEqual(provided, secret)) {
    return jsonError("FORBIDDEN", "Jeton invalide.", 403);
  }

  const now = Date.now();
  const from = new Date(now + 2 * 3_600_000).toISOString();
  const to = new Date(now + 26 * 3_600_000).toISOString();

  const upcoming = await listAppointments({ from, to, blockingOnly: true });
  let sent = 0;

  // A group (same client, start and booking time) gets a single reminder.
  const groups = new Map<string, typeof upcoming>();
  for (const appointment of upcoming) {
    if (appointment.status === "CANCELLED") continue;
    const key = `${appointment.customer_id}|${appointment.start_at}|${appointment.created_at}`;
    groups.set(key, [...(groups.get(key) ?? []), appointment]);
  }

  for (const members of groups.values()) {
    let already = false;
    for (const member of members) {
      if (await hasReminderBeenSent(member.id)) already = true;
    }
    if (already) continue;
    await sendAppointmentEmail("reminder", members[0]);
    sent += 1;
  }

  return jsonOk({ considered: upcoming.length, sent });
});
