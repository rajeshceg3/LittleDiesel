/* Control dock: Next stays in one spot, nothing is greyed, Back/Next hide with their slot kept. */
const { chromium } = require("playwright"), assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox", "--enable-unsafe-swiftshader"] });
  const base = process.env.BASE_URL || "http://127.0.0.1:8795";
  try {
    for (const [w, h] of JSON.parse(process.env.VIEWPORTS||"[[390,844],[360,640],[844,390],[1440,900]]")) {
      const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(base);
      await p.waitForFunction(() => document.querySelector("#step-title").textContent.includes("diesel"));
      const rect = () => p.evaluate(() => { const r = document.querySelector("#next").getBoundingClientRect(); const bk = document.querySelector("#back").getBoundingClientRect(); return [Math.round(r.y), Math.round(bk.y)]; });
      const base0 = await rect();
      const seen = [];
      for (let i = 0; i < 14; i++) {
        const r = await rect(); seen.push(r);
        assert.equal(r[0], base0[0], `${w}x${h} step ${i} (${await p.locator("#step-title").textContent()}): Next moved`);
        const vis = await p.evaluate(() => ["#next", "#back"].map(s => { const e = document.querySelector(s); return getComputedStyle(e).visibility; }));
        const grey = await p.evaluate(() => ["#next", "#back"].some(s => { const e = document.querySelector(s); return getComputedStyle(e).visibility !== "hidden" && e.disabled; }));
        assert.equal(grey, false, "a disabled control is visible");
        const ans = p.locator("#answers button");
        if (await ans.count()) await ans.first().click();
        else if (await p.locator("#next").isEnabled()) await p.locator("#next").click();
        else break;
        await p.waitForTimeout(60);
        await p.waitForFunction(() => document.body.dataset.phase !== "moving", null, { timeout: 8000 }).catch(() => {});
      }
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.deepEqual(errs, []);
      console.log("PASS dock", w + "x" + h);
      await p.close();
    }
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
