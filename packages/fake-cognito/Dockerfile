# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# 開発とテスト専用の偽物の Cognito(docker compose の fake-cognito)。**本番には出さない**。
# 依存は Node の標準だけなので、ソースを置いて Node の型の取り除き(type stripping)でそのまま動かす。
# Cognito の設定(パスワードの決まりなど)は packages/shared の cognito-settings.json を読む(Terraform と同じ物)。
FROM node:26.15.1-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e
WORKDIR /app
COPY packages/shared/src/cognito-settings.json packages/shared/src/cognito-settings.json
COPY packages/fake-cognito/src packages/fake-cognito/src
USER node
EXPOSE 9231
HEALTHCHECK --interval=5s --timeout=3s --retries=10 \
  CMD ["node", "-e", "fetch('http://localhost:9231/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "packages/fake-cognito/src/server.ts"]
