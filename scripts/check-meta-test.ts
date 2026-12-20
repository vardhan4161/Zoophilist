import assert from "node:assert/strict";
import {once} from "node:events";
async function check() {
  delete process.env.DATABASE_URL;
  process.env.NODE_ENV = "production";
  process.env.ADMIN_PASSWORD = crypto.randomUUID();
  process.env.WHATSAPP_ACCESS_TOKEN = "mock";
  const {default:app} = await import("../artifacts/api-server/src/app");
  const {loadSettings} = await import("../artifacts/api-server/src/routes/settings");
  const settings = await loadSettings();
  Object.assign(settings,{whatsappEmployee:"9876543210",whatsappPhoneId:"12345"});
  const server = app.listen(0,"127.0.0.1");
  await once(server,"listening");
  const original = globalThis.fetch;
  try {
    const address = server.address();
    assert(address && typeof address === "object");
    const url = "http://127.0.0.1:"+address.port+"/api/";
    const post = (path:string,body:object,token="") => original(url+path,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(body)});
    const path = "settings/whatsapp-test";
    assert.equal((await post(path,{})).status,401);
    const {token} = await (await post("admin/login",{username:process.env.ADMIN_USERNAME||"admin",password:process.env.ADMIN_PASSWORD})).json();
    let sent = false;
    globalThis.fetch = async (url,init) => {
      assert.equal(url, "https://graph.facebook.com/v25.0/12345/messages");
      const payload = JSON.parse(String(init?.body));
      assert.equal(payload.to,"919876543210");
      assert.deepEqual(payload.template, {
        name: "jaspers_market_order_confirmation_v1", language: { code: "en_US" },
        components: [{ type: "body", parameters: [
          { type: "text", text: "John Doe" },
          { type: "text", text: "123456" },
          { type: "text", text: "Dec 20, 2026" },
        ] }],
      });
      sent=true;
      return Response.json({messages:[{id:"mock"}]});
    };
    assert.equal((await post(path,{},token)).status,400);
    assert(!sent);
    assert.equal((await post(path,{sender:"12345",recipient:"9876543210"},token)).status,200);
    assert(sent);
  } finally { globalThis.fetch=original;server.close(); }
}
check().catch(e=>{console.error(e);process.exitCode=1});
