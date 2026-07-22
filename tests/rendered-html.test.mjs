import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../", import.meta.url);

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server renders the finished Hikari game shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Hikari — Japanese Learning Game<\/title>/i);
  assert.match(html, /<iframe[^>]+src="\/index\.html"/i);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("server exposes the root game file to the hosted shell", async () => {
  const response = await render("/index.html");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  assert.match(await response.text(), /Choose your path/);
});

test("standalone root index includes the complete accessible game", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /Choose your path/);
  assert.doesNotMatch(html, /class="hero"|heroStart|Learn gently/);
  assert.match(html, /Translations/);
  assert.match(html, /Vocabulary/);
  assert.match(html, /Alphabets/);
  assert.match(html, /Radicals/);
  assert.match(html, /Your learning progress/);
  assert.doesNotMatch(html, /learning garden|daily Japanese garden|taking root/i);
  assert.doesNotMatch(html, /data-mode="progress"/);
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /hikariMotion/);
  assert.match(html, /@keyframes screenIn \{ from \{ opacity: 0; \} to \{ opacity: 1; \} \}/);
  assert.match(html, /\.screen\.active \{ display: block; animation: screenIn/);
  assert.match(html, /@keyframes petalFall/);
  assert.match(html, /class="petal-layer"/);
  assert.match(html, /\.motion-off \.petal-layer \{ display: none; \}/);
  assert.doesNotMatch(html, /@keyframes[^}]+translate/i);
  assert.match(html, /speechSynthesis/);
  assert.match(html, /localStorage/);
  assert.match(html, /Need a hint\?/);
  assert.match(html, /Hiragana \+ hints/);
  assert.match(html, /const hiragana = \[/);
  assert.match(html, /jp:"さ",romaji:"sa"/);
  assert.match(html, /jp:"に",romaji:"ni"/);
  assert.match(html, /🪡🧵 needle and thread/);
  assert.match(html, /vertical stokes making high noises/);
  assert.match(html, /her Jew nose/);
  assert.match(html, /woah, cold water!/);
  assert.match(html, /current\.item\.mnemonic/);
  assert.match(html, /data-filter="cat:Food"/);
  assert.match(html, /data-filter="sub:Sushi"/);
  assert.match(html, /data-filter="sub:Video games"/);
  assert.match(html, /words in the current study set/);
  assert.match(html, /id="themeToggle"/);
  assert.match(html, /--selected-bg: #e7efe9;/);
  assert.match(html, /\.chip\.active \{ color: var\(--selected-text\);/);
  assert.match(html, /id="hiraganaHeatmap"/);
  assert.match(html, /id="katakanaHeatmap"/);
  assert.match(html, /const kanaChartRows = \[/);
  assert.match(html, /\{label:"Y", sounds:\["ya",null,"yu",null,"yo"\]\}/);
  assert.match(html, /\{label:"W", sounds:\["wa",null,null,null,"wo"\]\}/);
  assert.match(html, /\["", "A", "I", "U", "E", "O"\]/);
  assert.match(html, /Reference library/);
  assert.match(html, /data-reference="radicals"/);
  assert.match(html, /Don’t know/);
  assert.match(html, />Skip</);
  assert.match(html, /Japanese → English/);
  assert.match(html, /English → Japanese/);
  assert.match(html, /Show English transliterations/);
  assert.match(html, /At least one direction stays on/);
  assert.match(html, /radicals\.filter\(item => level === 3 \|\| item\.level <= level\)/);
  assert.match(html, /Kanji Alive’s 214 traditional radicals/);
  assert.match(html, /id="kanjiPartsBtn"/);
  assert.match(html, /const kanjiParts = \{/);
  assert.doesNotMatch(html, /\["parts","Kanji radicals"\]/);
  assert.doesNotMatch(html, /\["hint","Combined shape"\]/);
  assert.match(html, /selectedMode === "radicals" && current\.item\.combinedParts\.length > 1/);
  assert.match(html, /item\.hint = item\.combinedParts\.length \? `Visible shape:/);
  assert.match(html, /In-quiz shape hints are adapted from/);
  assert.doesNotMatch(html, /item\.hint =[^\n]*item\.en/);
  assert.match(html, /KanjiVG/);

  const vocabularyBlock = html.match(/const vocabulary = \[([\s\S]*?)\n    \];/)?.[1] ?? "";
  const vocabularyKanji = new Set([...vocabularyBlock.matchAll(/jp:"([^"]+)"/g)].flatMap(([, word]) => [...word].filter((character) => /[一-龯]/.test(character))));
  const partsBlock = html.match(/const kanjiParts = \{([\s\S]*?)\n    \};/)?.[1] ?? "";
  const mappedKanji = new Set([...partsBlock.matchAll(/"([一-龯])":\{r:/g)].map(([, character]) => character));
  assert.deepEqual([...vocabularyKanji].filter((character) => !mappedKanji.has(character)), []);

  const radicalRows = html.match(/const radicalSource = `([\s\S]*?)`\.trim\(\);/)?.[1].trim().split("\n");
  assert.equal(radicalRows?.length, 214);
  assert.ok(radicalRows.every((row) => row.split("|").length === 3));

  const script = html.match(/<script>([\s\S]*)<\/script>/)?.[1];
  assert.ok(script, "inline game script is present");
  assert.doesNotThrow(() => new Function(script));
  await assert.rejects(access(new URL("../app/_sites-preview", projectRoot)));
});
