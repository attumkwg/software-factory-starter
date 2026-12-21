# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# リポジトリのルートを文脈にして作る: docker build -f apps/api/Dockerfile .
# 1つのイメージで API と移行(cli.js migrate)をまかなう。本番もプレビューも同じイメージ。
# 画面は別のイメージ(apps/web/Dockerfile)。

FROM node:26.15.1-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS build
# 外への通信を絞った devcontainer の中で作るとき、npm と pnpm(Node の fetch)にプロキシを使わせる。
# 空のとき(CI・本番)は何も変わらない(docs/designs/0057-ai-egress.md の 5 ①)
ARG NODE_USE_ENV_PROXY
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# pnpm は package.json の packageManager の版を入れる(Node 25 から corepack は Node に入っていない)。
# install のスクリプトは動かさない(pnpm の包みは使わない)。版の後ろに「+sha512…」が付いても外して渡す
RUN npm install -g --ignore-scripts "$(node -p 'require("./package.json").packageManager.split("+")[0]')"
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/error-reporting/package.json packages/error-reporting/
COPY packages/logging/package.json packages/logging/
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
# API と、API が使うパッケージの依存だけを入れる
RUN pnpm install --frozen-lockfile --filter "@app/api..."
COPY tsconfig.base.json ./
COPY packages/error-reporting packages/error-reporting
COPY packages/logging packages/logging
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @app/api build

# 実行用: シェルもパッケージ管理も無い distroless(攻撃面と Trivy の指摘を減らす)。root では動かさない。
FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661
WORKDIR /app
# Aurora へは TLS で、証明書も確かめる(sslmode=verify-full)。RDS の CA を Node に足す
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /etc/ssl/certs/rds-global-bundle.pem
ENV NODE_ENV=production \
    NODE_EXTRA_CA_CERTS=/etc/ssl/certs/rds-global-bundle.pem \
    MIGRATIONS_DIR=/app/drizzle \
    WEB_DIST_DIR=./web \
    PORT=3000
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/drizzle ./drizzle
# 使い捨ての DB(プレビュー)で接続ユーザーを作る SQL(cli.js init-roles)
COPY --from=build /repo/apps/api/db/init ./db/init
USER nonroot
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://localhost:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["--enable-source-maps", "dist/index.js"]
