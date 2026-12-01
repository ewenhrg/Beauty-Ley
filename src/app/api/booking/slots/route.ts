import { getSlots } from "@/server/availability";
import { movingGroup } from "@/server/booking";
import { handler, jsonOk } from "@/server/http";
import { asDateKey, asInteger, asString } from "@/server/validation";

export const dynamic = "force-dynamic";

/** Bookable start times for one service on one day. */
export const GET = handler(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const serviceId = asString(params.get("serviceId"), "serviceId");
  const date = asDateKey(params.get("date"), "date");
  const staffId = params.get("staffId") || undefined;
  const durationRaw = params.get("durationMin");
  const durationMin = durationRaw
    ? asInteger(durationRaw, "durationMin", { min: 5, max: 600 })
    : undefined;

  const moving = await movingGroup(params);

  const result = await getSlots(serviceId, date, staffId, new Date(), {
    durationMin,
    ...moving,
  });
  return jsonOk(result);
});
