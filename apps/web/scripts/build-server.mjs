// 画面のサーバー(server/index.ts)と TanStack Start の SSR を1つの JS にまとめる。
// 本番のイメージに node_modules を入れずに済み、検査の対象も減る(API の scripts/build.mjs と同じ考え)。
//   vite build が作る dist/server(SSR)を取り込んで dist/index.js を作る。dist/client(配る JS・CSS)はそのまま使う。
import { build } from "esbuild";

await build({
  entryPoints: { index: "server/index.ts" },
  outdir: "dist",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  sourcemap: true,
  // React などの開発用のコードを外す
  define: { "process.env.NODE_ENV": '"production"' },
  // CommonJS の依存が require を使うので、ESM の中で require を用意する。
  // 名前は vite が作る SSR(dist/server)の `createRequire as __createRequire` とぶつからない物にする(vite 8.4 から入る)。
  // API の束ね(apps/api/scripts/build.mjs)は vite の出力を通らないので `__createRequire` のまま
  banner: {
    js: "import { createRequire as __kitCreateRequire } from 'node:module'; const require = __kitCreateRequire(import.meta.url);",
  },
  logLevel: "info",
});
