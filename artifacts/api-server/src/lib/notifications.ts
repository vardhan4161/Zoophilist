import { whatsappRecipient } from "../lib/whatsapp-number";
import { logger } from "./logger";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BookingNotificationData {
  bookingId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  petName: string;
  petType: string;
  breed?: string | null;
  aggressive?: boolean | null;
  serviceName: string;
  preferredDate?: string | null;
  preferredTime?: string | null;
  address?: string | null;
  city?: string | null;
  area?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  mapUrl?: string | null;
  notes?: string | null;
  photoUrls?: string[];
  videoUrls?: string[];
}

// ─── Resend ───────────────────────────────────────────────────────────────────

function customerEmailHtml(b: BookingNotificationData): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Booking Confirmed — Zoophilist</title>
</head>
<body style="margin:0;padding:0;background:#0a0f0a;font-family:'Segoe UI',Arial,sans-serif;color:#e5e7eb;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0f0a;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#111;border-radius:16px;overflow:hidden;border:1px solid #1a2e1a;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#14532d,#16a34a);padding:32px 40px;text-align:center;">
              <div style="font-size:28px;font-weight:900;color:#fff;letter-spacing:-0.5px;">🐾 Zoophilist</div>
              <div style="color:#bbf7d0;font-size:14px;margin-top:4px;">Doorstep Pet Grooming in Hyderabad</div>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#22c55e;font-size:22px;margin:0 0 8px;">Booking Received! 🎉</h2>
              <p style="color:#9ca3af;margin:0 0 28px;font-size:15px;">
                Hi ${b.customerName}, we've received your booking request and will confirm shortly.
              </p>

              <!-- Booking ID -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0f0a;border-radius:12px;border:1px solid #1a2e1a;margin-bottom:24px;">
                <tr>
                  <td style="padding:20px;text-align:center;">
                    <div style="color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Your Booking ID</div>
                    <div style="color:#22c55e;font-size:24px;font-weight:900;letter-spacing:2px;">${b.bookingId}</div>
                    <div style="color:#6b7280;font-size:12px;margin-top:6px;">Keep this handy for reference</div>
                  </td>
                </tr>
              </table>

              <!-- Details -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #1f2d1f;">
                    <span style="color:#6b7280;font-size:13px;">Service</span>
                    <span style="float:right;color:#fff;font-size:13px;font-weight:600;">${b.serviceName}</span>
                  </td>
                </tr>
                ${b.preferredDate ? `<tr><td style="padding:8px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Preferred Date</span><span style="float:right;color:#fff;font-size:13px;font-weight:600;">${b.preferredDate}</span></td></tr>` : ""}
                ${b.preferredTime ? `<tr><td style="padding:8px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Preferred Time</span><span style="float:right;color:#fff;font-size:13px;font-weight:600;">${b.preferredTime}</span></td></tr>` : ""}
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #1f2d1f;">
                    <span style="color:#6b7280;font-size:13px;">Pet Name</span>
                    <span style="float:right;color:#fff;font-size:13px;font-weight:600;">${b.petName} (${b.petType})</span>
                  </td>
                </tr>
                ${(b.mapUrl || (b.latitude && b.longitude)) ? `<tr><td style="padding:8px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Doorstep Pin</span><span style="float:right;"><a href="${b.mapUrl || `https://www.google.com/maps?q=${b.latitude},${b.longitude}`}" target="_blank" style="color:#22c55e;font-size:13px;font-weight:600;text-decoration:none;">📍 View on Google Maps ↗</a></span></td></tr>` : ""}
              </table>

              <!-- Contact note -->
              <div style="background:#0d2010;border:1px solid #1a3a1a;border-radius:10px;padding:16px;margin-bottom:28px;">
                <p style="margin:0;color:#86efac;font-size:13px;">
                  📞 Our team will call you at <strong>${b.customerPhone}</strong> to confirm your appointment.
                  For immediate help, call <strong>+91 9515247704</strong>.
                </p>
              </div>

              <p style="color:#6b7280;font-size:12px;margin:0;text-align:center;">
                Zoophilist — Doorstep Pet Grooming in Hyderabad<br />
                <a href="mailto:zoophilistpetservice@gmail.com" style="color:#22c55e;">zoophilistpetservice@gmail.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function adminEmailHtml(b: BookingNotificationData): string {
  const mediaLinks = [
    ...(b.photoUrls ?? []).map((u, i) => `<a href="${u}" style="color:#22c55e;">Photo ${i + 1}</a>`),
    ...(b.videoUrls ?? []).map((u, i) => `<a href="${u}" style="color:#22c55e;">Video ${i + 1}</a>`),
  ].join(" &nbsp;·&nbsp; ");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>New Booking — ${b.bookingId}</title></head>
<body style="margin:0;padding:0;background:#0a0f0a;font-family:'Segoe UI',Arial,sans-serif;color:#e5e7eb;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0f0a;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#111;border-radius:16px;border:1px solid #1a2e1a;">
          <tr>
            <td style="background:#16a34a;padding:20px 32px;">
              <div style="color:#fff;font-size:18px;font-weight:700;">🐾 New Booking — ${b.bookingId}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h3 style="color:#22c55e;margin:0 0 16px;">Customer</h3>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                <tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Name</span><span style="float:right;color:#fff;font-size:13px;">${b.customerName}</span></td></tr>
                <tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Phone</span><span style="float:right;color:#fff;font-size:13px;">${b.customerPhone}</span></td></tr>
                ${b.customerEmail ? `<tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Email</span><span style="float:right;color:#fff;font-size:13px;">${b.customerEmail}</span></td></tr>` : ""}
                ${b.city ? `<tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">City / Area</span><span style="float:right;color:#fff;font-size:13px;">${[b.city, b.area].filter(Boolean).join(", ")}</span></td></tr>` : ""}
                ${b.address ? `<tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Address</span><span style="float:right;color:#fff;font-size:13px;">${b.address}</span></td></tr>` : ""}
                ${(b.mapUrl || (b.latitude && b.longitude)) ? `<tr><td style="padding:8px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Pinned Location</span><div style="margin-top:4px;"><a href="${b.mapUrl || `https://www.google.com/maps?q=${b.latitude},${b.longitude}`}" target="_blank" style="display:inline-block;background:#0284c7;color:#ffffff;text-decoration:none;padding:5px 12px;border-radius:6px;font-size:12px;font-weight:bold;">📍 View Pinned Location on Google Maps →</a></div></td></tr>` : ""}
              </table>

              <h3 style="color:#22c55e;margin:0 0 16px;">Pet</h3>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                <tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Name</span><span style="float:right;color:#fff;font-size:13px;">${b.petName}</span></td></tr>
                <tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Type / Breed</span><span style="float:right;color:#fff;font-size:13px;">${[b.petType, b.breed].filter(Boolean).join(", ")}</span></td></tr>
                <tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Aggressive</span><span style="float:right;color:${b.aggressive ? "#f87171" : "#86efac"};font-size:13px;font-weight:600;">${b.aggressive ? "⚠️ YES" : "No"}</span></td></tr>
              </table>

              <h3 style="color:#22c55e;margin:0 0 16px;">Service</h3>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                <tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Service</span><span style="float:right;color:#fff;font-size:13px;font-weight:600;">${b.serviceName}</span></td></tr>
                ${b.preferredDate ? `<tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Date</span><span style="float:right;color:#fff;font-size:13px;">${b.preferredDate}</span></td></tr>` : ""}
                ${b.preferredTime ? `<tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Time</span><span style="float:right;color:#fff;font-size:13px;">${b.preferredTime}</span></td></tr>` : ""}
                ${b.notes ? `<tr><td style="padding:6px 0;border-bottom:1px solid #1f2d1f;"><span style="color:#6b7280;font-size:13px;">Notes</span><span style="float:right;color:#fff;font-size:13px;">${b.notes}</span></td></tr>` : ""}
              </table>

              ${mediaLinks ? `<h3 style="color:#22c55e;margin:0 0 12px;">Media</h3><p style="margin:0 0 24px;font-size:13px;">${mediaLinks}</p>` : ""}

              <a href="${process.env.ADMIN_DASHBOARD_URL ?? "https://zoophilist.in/admin/requests"}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;">
                Open Dashboard →
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendBookingEmails(
  b: BookingNotificationData,
  resendApiKey: string,
  adminEmail: string,
): Promise<void> {
  if (!resendApiKey) {
    logger.warn("Resend API key not configured — skipping email notifications");
    return;
  }

  const send = async (to: string, subject: string, html: string, admin = false) => {
    const context = { bookingId: b.bookingId, audience: admin ? "admin" : "customer" };
    const post = (from: string) => fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${resendApiKey.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: to.trim(), subject, html }),
    });
    try {
      let res = await post("Zoophilist <noreply@zoophilist.in>");
      if (admin && res.status === 403 && /domain is not verified/i.test(await res.text())) {
        // Resend restricts its test sender to the account owner's own inbox.
        res = await post("Zoophilist <onboarding@resend.dev>");
      }
      if (!res.ok) logger.error({ ...context, status: res.status }, "Resend rejected email");
      else logger.info(context, "Resend accepted email");
    } catch {
      logger.error(context, "Resend request failed");
    }
  };

  const promises: Promise<void>[] = [];

  // Customer confirmation
  if (b.customerEmail) {
    promises.push(
      send(
        b.customerEmail,
        `Booking Received — ${b.bookingId} | Zoophilist`,
        customerEmailHtml(b),
      ),
    );
  }

  // Admin notification
  promises.push(
    send(
      adminEmail,
      `🐾 New Booking ${b.bookingId} — ${b.customerName} (${b.serviceName})`,
      adminEmailHtml(b),
      true,
    ),
  );

  await Promise.allSettled(promises);
}

// ─── Telegram ─────────────────────────────────────────────────────────────────

export async function sendTelegramNotification(
  b: BookingNotificationData,
  botToken: string,
  chatId: string,
  dashboardUrl?: string,
): Promise<void> {
  if (!botToken || !chatId) {
    logger.warn("Telegram not configured — skipping notification");
    return;
  }

  const text = [
    "🐾 New Zoophilist order " + b.bookingId,
    b.aggressive && "⚠️ Aggressive pet",
    "Customer: " + b.customerName,
    "Phone: " + b.customerPhone,
    "Pet: " + [b.petName, b.petType, b.breed].filter(Boolean).join(" · "),
    "Service: " + b.serviceName,
    "Requested: " + [b.preferredDate, b.preferredTime].filter(Boolean).join(" · "),
    "Address: " + [b.address, b.area, b.city].filter(Boolean).join(", "),
    !b.mapUrl && "No map pin supplied. Confirm the address by phone.",
    b.notes && "Notes: " + b.notes,
  ].filter(Boolean).join("\n").slice(0, 4000);

  const buttons = [];
  if (b.mapUrl) buttons.push([{ text: "📍 Open customer pin in Google Maps", url: b.mapUrl }]);
  if (dashboardUrl?.startsWith("https://")) {
    buttons.push([{ text: "Open dashboard", url: dashboardUrl }]);
  }
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken.trim()}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          chat_id: chatId.trim(),
          text,
          disable_web_page_preview: true,
          reply_markup: buttons.length ? { inline_keyboard: buttons } : undefined,
        }),
      },
    );
    if (!res.ok) {
      logger.error({ status: res.status, bookingId: b.bookingId }, "Telegram notification failed");
    } else {
      logger.info({ bookingId: b.bookingId }, "Telegram notification sent");
    }
  } catch {
    logger.error({ bookingId: b.bookingId }, "Telegram notification error");
  }
}

export async function sendWhatsAppNotification(b: BookingNotificationData, settings: Record<string, string>) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || settings.whatsappAccessToken?.trim();
  const sender = settings.whatsappPhoneId?.trim();
  const to = whatsappRecipient(settings.whatsappEmployee);
  const name = settings.whatsappTemplate?.trim();
  const code = settings.whatsappLanguage?.trim();
  const context = { bookingId: b.bookingId };
  if (!token || !/^\d+$/.test(sender || "") || !/^[1-9]\d{7,14}$/.test(to || "") || !name || !code) {
    logger.warn(context, "WhatsApp employee alerts not configured");
    return;
  }
  const parameters = [b.bookingId, b.serviceName, b.mapUrl || "No pin supplied"].map(value => ({
    type: "text", text: value.replace(/\s+/g, " ").trim().slice(0, 200) || "See dashboard",
  }));
  try {
    const res = await fetch(`https://graph.facebook.com/v23.0/${sender}/messages`, {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to, type: "template",
        template: { name, language: { code }, components: [{ type: "body", parameters }] },
      }),
    });
    if (res.ok) logger.info(context, "WhatsApp API accepted employee alert");
    else logger.error({ ...context, status: res.status }, "WhatsApp rejected employee alert");
  } catch {
    logger.error(context, "WhatsApp request failed");
  }
}
