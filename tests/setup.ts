import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// Runs before each test file is imported: every file gets its own throwaway
// JSON store, so tests never read or write the dev data in `.data/`.
const dir = mkdtempSync(path.join(tmpdir(), "beauty-ley-test-"));
process.env.BOOKING_JSON_FILE = path.join(dir, "booking.json");
process.env.BOOKING_STORE = "json";
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.RESEND_API_KEY;
delete process.env.NTFY_TOPIC;
delete process.env.TELEGRAM_BOT_TOKEN;
