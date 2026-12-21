import { createHmac } from "node:crypto";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { takePendingMfa } from "../../src/auth/pending-mfa.ts";
import { takePendingSso } from "../../src/auth/pending-sso.ts";
import { readSession, type SessionConfig, writeSession } from "../../src/auth/session.ts";

// hono 5 から、署名つきの Cookie の署名に Cookie の名前が入る(hono の移行の手引き)。
// hono 4 で署名した Cookie(値だけを HMAC した形)は、出した直後も来る。そのとき例外にならず、
// 「無い」と同じ扱い(ログインし直し・MFA と SSO は始めから)になることを確かめる。

const cfg: SessionConfig = {
  secret: "s".repeat(32),
  idleSeconds: 3600,
  maxSeconds: 12 * 3600,
  secureCookie: false,
};
const USER = "11111111-1111-4111-8111-111111111111";
const TENANT = "22222222-2222-4222-8222-222222222222";

/** hono 4 の形: 「値.base64(HMAC-SHA256(秘密, 値))」(名前は署名に入らない) */
function signedLikeHono4(value: string) {
  const sig = createHmac("sha256", cfg.secret).update(value).digest("base64");
  return `${value}.${sig}`;
}

function app() {
  const a = new Hono();
  a.get("/login", async (c) => {
    const now = Math.floor(Date.now() / 1000);
    await writeSession(c, cfg, { userId: USER, tenantId: TENANT, loggedInAt: now });
    return c.text("ok");
  });
  a.get("/me", async (c) => c.json({ session: await readSession(c, cfg) }));
  a.get("/mfa", async (c) => c.json({ pending: await takePendingMfa(c, cfg) }));
  a.get("/sso", async (c) => c.json({ pending: await takePendingSso(c, cfg, "st") }));
  return a;
}

const cookie = (name: string, value: string) => ({
  cookie: `${name}=${encodeURIComponent(value)}`,
});

describe("hono 4 で署名した Cookie(hono 5 に上げた直後)", () => {
  it("今の形で署名した sid は読める(比べる元)", async () => {
    const a = app();
    const set = (await a.request("/login")).headers.get("set-cookie") ?? "";
    const sid = set.split(";")[0] ?? "";
    const res = await a.request("/me", { headers: { cookie: sid } });
    expect(((await res.json()) as { session: { userId: string } | null }).session?.userId).toBe(
      USER,
    );
  });

  it("hono 4 の形の sid は、例外にならずログインしていない扱い", async () => {
    const now = Math.floor(Date.now() / 1000);
    const value = `${USER}.${TENANT}.${now + 3600}.${now}`;
    const res = await app().request("/me", { headers: cookie("sid", signedLikeHono4(value)) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ session: null });
  });

  it("hono 4 の形の MFA の途中・SSO の途中も、例外にならず「無い」扱い", async () => {
    const mfa = Buffer.from(
      JSON.stringify({ session: "x", email: "a@example.com", exp: 9_999_999_999 }),
    ).toString("base64url");
    const r1 = await app().request("/mfa", { headers: cookie("mfa", signedLikeHono4(mfa)) });
    expect(r1.status).toBe(200);
    expect(await r1.json()).toEqual({ pending: null });

    const sso = Buffer.from(
      JSON.stringify({ state: "st", verifier: "v", provider: "p", exp: 9_999_999_999 }),
    ).toString("base64url");
    const r2 = await app().request("/sso", { headers: cookie("sso", signedLikeHono4(sso)) });
    expect(r2.status).toBe(200);
    expect(await r2.json()).toEqual({ pending: null });
  });
});
