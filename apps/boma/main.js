// The demo has no server. This answers the page's requests here in the browser, so nothing is sent anywhere.

import { AI_OFF, Boma, handle } from "./house.js";
import { respond } from "./chat.js";

const boma = new Boma();
boma.house.start();
const network = globalThis.fetch;

function talk(text) {
  boma.say("you", text);
  if (!boma.aiEnabled) boma.say("problem", AI_OFF);
  else boma.say("boma", respond(boma, text));
  return new Response("{}\n", { headers: { "Content-Type": "application/x-ndjson" } });
}

globalThis.fetch = async (address, options = {}) => {
  if (typeof address !== "string" || !address.startsWith("/api/")) return network(address, options);
  const path = address.slice(5), body = options.body ? JSON.parse(options.body) : {};
  if (path === "chat") return talk(body.text);
  const [status, answer] = handle(boma, options.method ?? "GET", path, body);
  return new Response(JSON.stringify(answer), { status, headers: { "Content-Type": "application/json" } });
};
