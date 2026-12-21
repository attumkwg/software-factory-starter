import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.ts";
import { loadConfig } from "../../src/config.ts";
import type { RootDb } from "../../src/db/client.ts";
import { createLogger } from "../../src/logger.ts";

// よそのサイトから、ログイン中の人のブラウザに書き込みを送らせない(hono の csrf。app.ts)。
// hono の大きい版を上げると中身ごと入れ替わるので、効いていることをここで固定する。
// csrf は authenticate より前に動くので、DB が無くても 403 で止まる(通れば 401 になる)。

function appWithoutDb() {
  const config = loadConfig({
    APP_ENV: "test",
    DATABASE_URL: "postgres://unused",
    SESSION_SECRET: "x".repeat(32),
  });
  return createApp({ config, db: {} as RootDb, logger: createLogger({ level: "silent" }) });
}

const post = (path: string, headers: Record<string, string>) =>
  appWithoutDb().request(path, { method: "POST", headers, body: "name=x" });

describe("よそのサイトからの書き込み(CSRF)", () => {
  it("同じ Origin なら csrf は通す(ログインが無いので 401)", async () => {
    const res = await post("/api/projects", {
      origin: "http://localhost",
      "content-type": "application/json",
    });
    expect(res.status).toBe(401);
  });

  it("よその Origin と Cookie つきの POST は 403", async () => {
    const res = await post("/api/projects", {
      origin: "https://evil.example",
      cookie: "sid=x",
      "content-type": "application/x-www-form-urlencoded",
    });
    expect(res.status).toBe(403);
  });

  it("Origin の無いフォームの本文は 403", async () => {
    const res = await post("/api/projects", {
      cookie: "sid=x",
      "content-type": "application/x-www-form-urlencoded",
    });
    expect(res.status).toBe(403);
  });

  it("守りを外すのは SCIM の入口(/api/scim/v2/ の下)だけ。似せた道すじは外れない", async () => {
    for (const path of ["/api/scim/v2x/Users", "/api/scim/v2/../projects"]) {
      const res = await post(path, {
        origin: "https://evil.example",
        "content-type": "application/x-www-form-urlencoded",
      });
      expect(res.status, path).toBe(403);
    }
  });
});
