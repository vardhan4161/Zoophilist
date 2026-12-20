import { whatsappRecipient } from "../lib/whatsapp-number";
import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, settingsTable } from "@workspace/db";
import { requireAdmin } from "./admin";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// ─── Default values ───────────────────────────────────────────────────────────

const DEFAULTS: Record<string, string> = {
  phone: "+91 9515247704",
  email: "zoophilistpetservice@gmail.com",
  address: "Doorstep grooming in Hyderabad only",
  workingHoursStart: "08:00",
  workingHoursEnd: "20:00",
  workingDays: "Monday–Sunday",
  instagramUrl: "https://instagram.com/zoophilist",
  facebookUrl: "https://facebook.com/zoophilist",
  youtubeUrl: "https://youtube.com/zoophilist",
  whatsappNumber: "+919515247704",
  seoTitle: "Zoophilist — Doorstep Pet Grooming in Hyderabad",
  seoDescription: "Hyderabad’s premium doorstep pet grooming platform. Certified groomers at your home.",
  whatsappAccessToken: "",
  whatsappPhoneId: "",
  whatsappEmployee: "",
  whatsappTemplate: "zoophilist_new_booking",
  whatsappLanguage: "en_US",
  telegramBotToken: "",
  telegramChatId: "",
  resendApiKey: "",
  cloudinaryCloudName: "",
  cloudinaryApiKey: "",
  adminEmail: "zoophilistpetservice@gmail.com",
};

// In-memory cache (loaded from DB on first request)
let cache: Record<string, string> | null = null;

export async function loadSettings(): Promise<Record<string, string>> {
  if (cache) return cache;
  try {
    const rows = await db.select().from(settingsTable);
    const fromDb: Record<string, string> = {};
    rows.forEach((r) => { fromDb[r.key] = r.value; });
    // Merge: DB values override defaults; env vars override everything at read time
    cache = { ...DEFAULTS, ...fromDb };
    logger.info("Settings loaded from DB");
  } catch (err) {
    logger.error({ err }, "Failed to load settings from DB — using defaults");
    cache = { ...DEFAULTS };
  }
  return cache;
}

// Exported so booking route can read live config without a full HTTP round-trip
export const businessSettings = new Proxy({} as Record<string, string>, {
  get(_target, key: string) {
    // Return from cache synchronously; falls back to DEFAULTS if not yet loaded
    return (cache ?? DEFAULTS)[key] ?? "";
  },
});

const SENSITIVE_KEYS = new Set(["whatsappAccessToken", "telegramBotToken", "resendApiKey", "cloudinaryApiKey"]);

function maskSensitive(settings: Record<string, string>): Record<string, string> {
  const masked = { ...settings };
  for (const key of SENSITIVE_KEYS) {
    if (masked[key]) masked[key] = "••••••••";
  }
  return masked;
}

const ALLOWED_KEYS = new Set(Object.keys(DEFAULTS));

// ─── Routes ───────────────────────────────────────────────────────────────────

router.get("/settings", requireAdmin, async (_req, res): Promise<void> => {
  const settings = await loadSettings();
  res.json(maskSensitive(settings));
});

router.put("/settings", requireAdmin, async (req, res): Promise<void> => {
  const settings = await loadSettings();
  const updates: Record<string, string> = {};

  for (const [key, val] of Object.entries(req.body)) {
    if (!ALLOWED_KEYS.has(key)) continue;
    if (typeof val !== "string") continue;
    if (val === "••••••••") continue; // Don't overwrite with masked placeholder
    updates[key] = val;
  }

  if (Object.keys(updates).length === 0) {
    res.json({ success: true, message: "No changes" });
    return;
  }

  try {
    // Upsert each changed key into the DB
    await Promise.all(
      Object.entries(updates).map(([key, value]) =>
        db
          .insert(settingsTable)
          .values({ key, value, updatedAt: new Date() })
          .onConflictDoUpdate({ target: settingsTable.key, set: { value, updatedAt: new Date() } }),
      ),
    );

    // Update cache
    Object.assign(settings, updates);

    res.json({ success: true, message: "Settings saved" });
  } catch (err) {
    logger.error({ err }, "Failed to save settings");
    res.status(500).json({ error: "Failed to save settings" });
  }
});

// Only an explicit admin action sends Meta's sample. Never include booking details.
router.post("/settings/whatsapp-test", requireAdmin, async (req, res): Promise<void> => {
  const settings = await loadSettings();
  const sender = settings.whatsappPhoneId?.trim();
  const to = whatsappRecipient(settings.whatsappEmployee);
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || settings.whatsappAccessToken?.trim();
  if (!token || !/^\d+$/.test(sender || "") || !/^[1-9]\d{7,14}$/.test(to || "") ||
      req.body?.recipient !== settings.whatsappEmployee || req.body?.sender !== settings.whatsappPhoneId) {
    res.status(400).json({ error: "Save a valid sender ID, token and verified recipient with country code first." });
    return;
  }
  try {
    const result = await fetch(`https://graph.facebook.com/v25.0/${sender}/messages`, {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "template",
        template: {
          name: "jaspers_market_order_confirmation_v1",
          language: { code: "en_US" },
          components: [{
            type: "body",
            parameters: ["John Doe", "123456", "Dec 20, 2026"].map(text => ({ type: "text", text })),
          }],
        } }),
    });
    const data = await result.json();
    if (!result.ok || !data.messages?.[0]?.id) {
      const code = Number(data.error?.code);
      const error = code === 190 ? "Generate a fresh Meta token and save it." :
        code === 131030 ? "Verify this recipient in Meta’s Try it out page." :
        "Check your Meta test sender, recipient and permissions.";
      res.status(502).json({ error: code ? `Meta error ${code}. ${error}` : error });
      return;
    }
    res.json({ accepted: true });
  } catch {
    res.status(502).json({ error: "Could not confirm the result. Check WhatsApp before retrying." });
  }
});

export default router;
