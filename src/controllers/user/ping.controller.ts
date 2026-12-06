import { Elysia } from "elysia";
import { log } from "../../../lib/log";

/** GET / - ping for uptime / connectivity checks */
export const pingController = new Elysia().get("/", async () => {
  const uptime = await log.uptime();

  log.out(`GET request at /`, "ping-controller");
  log.out(`Lilypad API uptime: ${uptime}`, "ping-controller");
  
  return { ok: true, version: 0.21, uptime: uptime };
});
