import assert from "node:assert/strict";
import { once } from "node:events";

// Exercise the real router without a production database or outbound alerts.
async function check() {
  for (const key of ["DATABASE_URL", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "RESEND_API_KEY"]) {
    delete process.env[key];
  }
  process.env.NODE_ENV = "production";
  const { default: app } = await import("../artifacts/api-server/src/app");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert(address && typeof address === "object");
    const url = `http://127.0.0.1:${address.port}/api/bookings`;
    const data = {
      customerName: "Test", customerPhone: "0000000000", petName: "Test", petType: "Dog",
      city: "Hyderabad", area: "Madhapur", address: "Example street 10",
      serviceId: "s1", serviceName: "Spa Bath", latitude: "17.445", longitude: "78.39",
    };
    const submit = (changes: Partial<typeof data>) => fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, ...changes }),
    });
    assert.equal((await fetch(url)).status, 401);
    for (const invalid of [{ city: "Mumbai" }, { latitude: "19.076", longitude: "72.87" }, { longitude: "" }]) {
      assert.equal((await submit(invalid)).status, 400);
    }
    const local = await submit({});
    assert.equal(local.status, 201);
    assert.equal(new URL((await local.json()).mapUrl).searchParams.get("query"), "17.445000,78.390000");
    assert.equal((await submit({ latitude: "", longitude: "" })).status, 201);
  } finally {
    server.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
