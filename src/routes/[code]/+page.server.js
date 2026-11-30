import { error } from "@sveltejs/kit";
import { readSite } from "#lib/server/site.js";

// One page per client code. Each page receives only its own client's data.
export function entries() {
  return readSite().clients.map((c) => ({ code: c.code }));
}

export function load({ params }) {
  const site = readSite();
  const client = site.clients.find((c) => c.code === params.code);
  if (!client) error(404, "Not found");
  return {
    client: { name: client.name, active: client.active, completed: client.completed },
    builtAt: site.builtAt,
    today: site.today,
    timeZone: site.timeZone,
    demo: site.demo,
  };
}
