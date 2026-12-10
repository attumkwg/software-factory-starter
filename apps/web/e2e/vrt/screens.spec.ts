import { expect, type Page, test } from "@playwright/test";
import { loginAs } from "../helpers.ts";
import { SCREENS } from "./screens.ts";

// 主な画面を撮り、基準の画像(__screenshots__/<desktop|mobile>/<id>.png)と比べる。見るだけ(書き込まない)。
// 設定は playwright.vrt.config.ts(ブラウザは Docker の中)。手順は docs/guides/vrt.md

// 日によって変わる文字(作った日など。format.ts の 2026/10/24 の形)は塗る
const DATE = /^\d{4}\/\d{1,2}\/\d{1,2}$/;
// 塗るだけでは足りない: 日付の文字の幅が日によって変わり(2026/11/14 と 2026/12/10)、表の列の幅ごとずれる。
// 種データの作った日は DB を作った日なので、CI(毎回まっさら)と手元(前に作った DB)で日付が違う。撮る前に決まった日付に置き換える
// 2026/10/24 は、今の基準の画像(2026/11/14 で撮った)と同じ幅になる日付
const FIXED_DATE = "2026/10/24";

async function fixDates(page: Page) {
  // ブラウザの JS がつながる(hydration)前に書き換えると、React が元の日付に戻しうる。読み込みが落ち着いてから置き換える
  await page.waitForLoadState("networkidle");
  // 正規表現はブラウザへ渡せない(値として送られる)ので、source の文字で渡す
  await page.evaluate(
    ([source, fixed]) => {
      const date = new RegExp(source);
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (date.test((node.textContent ?? "").trim())) node.textContent = fixed;
      }
    },
    [DATE.source, FIXED_DATE] as const,
  );
  // 置き換えたまま残っているか(戻っていれば、ここで落ちる)
  await expect(page.getByText(DATE).filter({ hasNotText: FIXED_DATE })).toHaveCount(0);
}

async function snap(page: Page, id: string) {
  await fixDates(page);
  await expect(page).toHaveScreenshot(`${id}.png`, {
    fullPage: true,
    // 置き換えた後も塗る: 置き換えの漏れ(日付が複数の文字のまとまりに割れた所など)の保険
    mask: [page.getByText(DATE)],
    // 塗った所は灰色(既定の桃色は目立ちすぎる)
    maskColor: "#9aa3ad",
  });
}

for (const screen of SCREENS) {
  test(`${screen.label}(${screen.path})`, async ({ page }) => {
    if (screen.as) await loginAs(page, screen.as);
    await page.goto(screen.path);
    await expect(page.getByRole("heading", { name: screen.heading, level: 1 })).toBeVisible();
    await snap(page, screen.id);
  });
}

test("部品の一覧(確認のダイアログ)", async ({ page }) => {
  await page.goto("/design-system");
  const dialog = page.getByRole("alertdialog", { name: "見本を消しますか?" });
  // SSR の HTML が先に出るので、ブラウザの JS がつながる前に押すと何も起きない。開くまで押し直す
  await expect(async () => {
    await page.getByRole("button", { name: "消す" }).click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  // ダイアログだけを撮る。ダイアログと暗い幕は画面に固定(position: fixed)なので、ページ全体で撮ると、
  // 押したときに動いたスクロールの位置で写る場所が変わる(撮るたびにずれて落ちた。2026-10-24 の CI)
  await expect(dialog).toHaveScreenshot("design-system-dialog.png");
});
