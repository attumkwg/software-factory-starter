// 背景の AI(.github/workflows/claude.yml)が、--allowedTools を厳しい一覧のまま使っているか。
// claude-code-action は v1.0.273 から既定が自動モード(auto)で、--permission-mode を書かないと一覧の外の操作も
// 安全の見立てが通れば動く(設計書 0057 の 3)。1行消すだけで静かに崩れるので、ここで止める。
// node --test scripts/claude-workflow.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const text = readFileSync(".github/workflows/claude.yml", "utf8");

/** claude_args: >- の下の、字下げが深い行(折りたたまれて1つの引数の列になる所) */
function claudeArgs() {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => /^\s*claude_args:\s*>-?\s*$/.test(l));
  assert.notEqual(start, -1, "claude.yml に claude_args: >- が無い");
  const indent = lines[start].search(/\S/);
  const body = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim() !== "" && line.search(/\S/) <= indent) break;
    body.push(line.trim());
  }
  return body.join(" ");
}

test("claude_args に --permission-mode default があり、ほかのモードを書いていない", () => {
  const args = claudeArgs();
  const modes = [...args.matchAll(/--permission-mode[ =](\S+)/g)].map((m) => m[1]);
  assert.deepEqual(
    modes,
    ["default"],
    `--permission-mode は default を1つだけ(見つかった物: ${modes.join(", ") || "なし"})`,
  );
});

test("claude_args に --allowedTools がある(default のモードで許す操作の一覧)", () => {
  assert.match(claudeArgs(), /--allowedTools "[^"]+"/);
});
