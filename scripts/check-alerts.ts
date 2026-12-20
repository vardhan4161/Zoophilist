import assert from "node:assert/strict";
import { sendBookingEmails, sendWhatsAppNotification } from "../artifacts/api-server/src/lib/notifications";

async function check() {
  const booking = {
    bookingId: "ZOO-TEST", customerName: "Example", customerPhone: "0000000000",
    customerEmail: "customer@example.com", serviceName: "Spa Bath", petName: "Example",
    petType: "Dog", mapUrl: "https://www.google.com/maps/search/?api=1&query=17.44%2C78.39",
  };
  const requests: any[] = [];
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (_, options) => {
      const body = JSON.parse(String(options?.body));
      requests.push(body);
      if (body.from?.includes("zoophilist.in")) return new Response("domain is not verified", { status: 403 });
      return new Response("{}");
    };
    await sendBookingEmails(booking, "test", "admin@example.com");
    assert.equal(requests.length, 3);
    assert.match(requests[2].from, /onboarding@resend.dev/);
    assert.equal(requests[2].to, "admin@example.com");
    assert.ok(requests[2].html.includes("zoophilist.in/admin/requests"));
    await sendWhatsAppNotification(booking, {});
    assert.equal(requests.length, 3);
    await sendWhatsAppNotification(booking, {
      whatsappAccessToken: "test", whatsappEmployee: "+91 9999999999",
      whatsappPhoneId: "123456", whatsappTemplate: "zoophilist_new_booking", whatsappLanguage: "en_US",
    });
    assert.equal(requests[3].to, "919999999999");
    assert.deepEqual(requests[3].template.components[0].parameters.map((x: any) => x.text),
      [booking.bookingId, booking.serviceName, booking.mapUrl]);
  } finally {
    globalThis.fetch = original;
  }
}
check().catch(err => { console.error(err); process.exitCode = 1; });
