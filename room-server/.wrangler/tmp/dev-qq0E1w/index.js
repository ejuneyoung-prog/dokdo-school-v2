var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
import { DurableObject } from "cloudflare:workers";

// src/rules.js
var AUTO_CAP = 24;
var LINK_CAP = 40;
var ALL_CAP = 400;
var MAX_BYTES = 200;
var MIN_GAP = 180;
var STALE = 75e3;
var PHRASES = 5;
var VIEWS = ["", "camp", "stay", "dock"];
var ABC = "abcdefghjkmnpqrstuvwxyz23456789";
var CODE = /^[a-hjkmnp-z2-9]{5}$/;
var goodCode = /* @__PURE__ */ __name((x) => typeof x === "string" && CODE.test(x), "goodCode");
var newCode = /* @__PURE__ */ __name((n = 5, rand = (k) => crypto.getRandomValues(new Uint8Array(k))) => [...rand(n)].map((b) => ABC[b % ABC.length]).join(""), "newCode");
var num = /* @__PURE__ */ __name((v, lo, hi) => typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null, "num");
function tidy(text) {
  if (typeof text !== "string" || text.length > MAX_BYTES) return null;
  let q;
  try {
    q = JSON.parse(text);
  } catch {
    return null;
  }
  if (!q || typeof q !== "object" || Array.isArray(q)) return null;
  const x = num(q.x, -3e3, 3e3), z = num(q.z, -3e3, 3e3);
  if (x === null || z === null) return null;
  return {
    x: Math.round(x * 10) / 10,
    z: Math.round(z * 10) / 10,
    r: Math.round((num(q.r, -1e3, 1e3) ?? 0) * 100) / 100,
    h: Math.round((num(q.h, 0, 1) ?? 0.5) * 1e3) / 1e3,
    k: Number.isInteger(q.k) ? q.k & 127 : 0,
    v: VIEWS.includes(q.v) ? q.v : "",
    s: Number.isInteger(q.s) && q.s > 0 && q.s <= PHRASES ? q.s : 0
  };
}
__name(tidy, "tidy");
function pickRoom(counts, wanted) {
  let all = 0;
  for (const n of counts.values()) all += n;
  if (all >= ALL_CAP) return null;
  if (goodCode(wanted) && (counts.get(wanted) || 0) < LINK_CAP) return wanted;
  let best = null, most = 0;
  for (const [c, n] of counts) if (n < AUTO_CAP && n > most) {
    best = c;
    most = n;
  }
  return best || newCode();
}
__name(pickRoom, "pickRoom");
var HOME = "https://dokdo-school-v2.vercel.app";
var PREVIEW = /^https:\/\/dokdo-school-v2-[a-z0-9-]+-dokdo-korea\.vercel\.app$/;
var LOCAL = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/;
var goodOrigin = /* @__PURE__ */ __name((o, local) => o === HOME || PREVIEW.test(o || "") || !!local && LOCAL.test(o || ""), "goodOrigin");

// src/index.js
var Sea = class extends DurableObject {
  static {
    __name(this, "Sea");
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.last = /* @__PURE__ */ new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  all() {
    return this.ctx.getWebSockets().map((ws) => [ws, ws.deserializeAttachment()]).filter(([, a]) => a && !a.gone);
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/count") return Response.json({ n: this.all().length });
    const counts = /* @__PURE__ */ new Map();
    for (const [, a] of this.all()) counts.set(a.room, (counts.get(a.room) || 0) + 1);
    const room = pickRoom(counts, url.searchParams.get("with"));
    if (!room) return new Response("full", { status: 503 });
    const [client, server] = Object.values(new WebSocketPair()), id = newCode(10);
    const peers = this.all().filter(([, a]) => a.room === room && a.p).map(([, a]) => ({ id: a.id, p: a.p }));
    this.ctx.acceptWebSocket(server, [room]);
    server.serializeAttachment({ id, room, at: Date.now(), p: null });
    server.send(JSON.stringify({ t: "hi", id, room, peers }));
    if (!await this.ctx.storage.getAlarm()) await this.ctx.storage.setAlarm(Date.now() + 6e4);
    return new Response(null, { status: 101, webSocket: client });
  }
  tell(room, except, message) {
    const text = JSON.stringify(message);
    for (const ws of this.ctx.getWebSockets(room)) if (ws !== except && !ws.deserializeAttachment()?.gone) try {
      ws.send(text);
    } catch {
    }
  }
  webSocketMessage(ws, text) {
    const a = ws.deserializeAttachment();
    if (!a || a.gone) return;
    const now = Date.now();
    if (now - (this.last.get(a.id) || 0) < MIN_GAP) return;
    this.last.set(a.id, now);
    const p = tidy(text);
    if (!p) return;
    ws.serializeAttachment({ ...a, at: now, p });
    this.tell(a.room, ws, { t: "p", id: a.id, p });
  }
  bye(ws, code) {
    const a = ws.deserializeAttachment();
    if (!a || a.gone) return;
    ws.serializeAttachment({ ...a, gone: true });
    this.last.delete(a.id);
    this.tell(a.room, ws, { t: "bye", id: a.id });
    try {
      ws.close(code || 1e3);
    } catch {
    }
  }
  webSocketClose(ws) {
    this.bye(ws);
  }
  webSocketError(ws) {
    this.bye(ws);
  }
  // 창을 닫지 못하고 사라진 배를 치운다. 아무도 없으면 알람도 끝난다.
  async alarm() {
    const now = Date.now();
    for (const [ws, a] of this.all()) {
      const beat = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0;
      if (now - Math.max(beat, a.at) > STALE) this.bye(ws, 4e3);
    }
    if (this.all().length) await this.ctx.storage.setAlarm(now + 6e4);
  }
};
var src_default = {
  async fetch(req, env) {
    const url = new URL(req.url), sea = env.SEA.get(env.SEA.idFromName("dokdo"));
    if (url.pathname === "/count" && req.method === "GET") {
      const r = await sea.fetch(req);
      return new Response(r.body, { headers: { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "public, max-age=20" } });
    }
    if (url.pathname === "/ws") {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
      if (!goodOrigin(req.headers.get("Origin"), env.ALLOW_LOCAL === "1")) return new Response("not here", { status: 403 });
      return sea.fetch(req);
    }
    return new Response("\uB3C5\uB3C4 \uC6D4\uB4DC \uC911\uACC4 \uC11C\uBC84\uC785\uB2C8\uB2E4.", { status: url.pathname === "/" ? 200 : 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
};

// ../../../../tmp/claude-0/s/681339146378/scratchpad/room/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../tmp/claude-0/s/681339146378/scratchpad/room/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-qYlGQW/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../../../tmp/claude-0/s/681339146378/scratchpad/room/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-qYlGQW/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  Sea,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
