import { Elysia, type Context } from "elysia";
import { userController } from "./controllers/user/user.controller";
import { contentController as feedController } from "./controllers/user/feed.controller";
import { contentController } from "./controllers/user/content.controller";
import swagger from "@elysiajs/swagger";
import { adminController } from "./controllers/admin/admin.controller";
import { testController } from "./controllers/test/test.controller";
import { pingController } from "./controllers/user/ping.controller";
import { specialController } from "./controllers/admin/special.controller";
import { auth } from "../lib/auth/auth";
import { cors } from "@elysiajs/cors";
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_MAX_REQUESTS,
} from "./service/rate-limit.service";
import { err, log } from "../lib/log";
import { ERROR_CODES } from "./models/error.models";
import { prismaCode } from "../lib/prisma";

const AUTH_ROUTE = "/auth/*";

const betterAuthView = (context: Context) => {
  const BETTER_AUTH_ACCEPT_METHODS = ["POST", "GET"];

  if (BETTER_AUTH_ACCEPT_METHODS.includes(context.request.method)) {
    return auth.handler(context.request);
  } else {
    context.set.status = 405;
  }
};

export const app = new Elysia()
  .use(cors())
  .use(swagger())
  .onError(({ code, error, set }) => {
    //handle elysia errors
    switch (code) {
      case 'INVALID_FILE_TYPE':
      case 'PARSE':
      set.status = 400;
      log.err(
        400,
        `Failed to Parse JSON: ${error.message}`,
        "app",
      );
      return { error: ERROR_CODES.INVALID_JSON };
      case 'VALIDATION':
        set.status = 400;
        log.err(
          400,
          `Validation failed: ${error.all.map((e) => e.message).join(", ")}`,
          "app",
        );
        return { error: ERROR_CODES.VALIDATION };
      case 'NOT_FOUND':
        set.status = 404;
        log.err(
          404,
          `Path Not Found: ${error.message}`,
          "app",
        );
        return { error: ERROR_CODES.INVALID_ID };
    }

    //get prisma code
    const pCode = prismaCode(error);

    //handle prisma error
    switch (pCode) {
      case "P2000": set.status = 400;
        log.err(
          400,
          `Field Too Long.`,
          "app",
          );
        return { error: ERROR_CODES.INVALID_FIELD };
      case "P2002": set.status = 409;
        log.err(
          409,
          `Unique Constraint Violated.`,
          "app",
          );
        return { error: ERROR_CODES.CONFLICT };
      case "P2003": set.status = 409;
        log.err(
          409,
          `Violated Foreien Key constraints.`,
          "app",
        );
        return { error: ERROR_CODES.INVALID_ID };
      case "P2025": set.status = 404;
        log.err(
          404,
          `Not Found.`,
          "app",
          );
        return { error: ERROR_CODES.INVALID_ID };
    }

    set.status = 500;
    log.err(
      500,
      `Unknown Error.`,
      "app",
    );
    return { error: ERROR_CODES.INTERNAL_SERVER };
  })
  .onBeforeHandle(async ({ request, set }) => {
    // Rate limiting
    const ip = getClientIp(request, app.server);

    if (ip === "unknown") {
      log.warn(`Request from an unknown IP!`, "core");
    } else {
      log.out(`Request from ${ip}`, "core");
    }
    const result = await checkRateLimit(ip);
    const retryAfterSeconds = Math.ceil((result.resetAt - Date.now()) / 1000);

    set.headers["X-RateLimit-Limit"] = String(RATE_LIMIT_MAX_REQUESTS);
    set.headers["X-RateLimit-Remaining"] = String(result.remaining);
    set.headers["X-RateLimit-Reset"] = String(
      Math.floor(result.resetAt / 1000),
    );

    if (result.limited) {
      set.headers["Retry-After"] = String(Math.max(1, retryAfterSeconds));
      set.status = 429;
      log.err(429, `Rate limit exceeded for ${ip}`, "core");
      return { error: "RATE_LIMIT_EXCEEDED" };
    }
  })
  .group("/api", (app) =>
    app
      .all(AUTH_ROUTE, betterAuthView)
      .use(pingController)
      .use(userController)
      .use(feedController)
      .use(specialController)
      .use(contentController)
      .use(adminController)
      .use(testController),
  );
