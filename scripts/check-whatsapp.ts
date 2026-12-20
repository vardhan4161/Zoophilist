import assert from "node:assert/strict";
import { prepareMessage, bookingMessage, whatsappLink } from "../artifacts/zoophilist/src/lib/booking-message";
const pin = "https://www.google.com/maps/search/?api=1&query=17.44%2C78.39";
prepareMessage({ bookingId: "ZOO-1", customerName: "Test", customerPhone: "+91000",
  petName: "Tom & Jerry", petType: "Cat", serviceName: "Grooming", preferredDate: "2026-12-29",
  preferredTime: "Morning", address: "Flat #5", area: "Madhapur", city: "Hyderabad", mapUrl: pin }, 1599);
const url = new URL(whatsappLink(bookingMessage("ZOO-1")));
assert.equal(url.pathname, "/919515247704");
for (const field of [pin,"Tom & Jerry","₹1,599","Flat #5"]) assert.ok(url.searchParams.get("text")?.includes(field));
assert.ok(!bookingMessage("ZOO-2").includes("Flat"));
process.exit(0);
