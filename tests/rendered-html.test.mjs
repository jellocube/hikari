import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const projectRoot = new URL("../", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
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

test("standalone index includes complete game and motion protections", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /Choose your path/);
  assert.doesNotMatch(html, /class="hero"|heroStart|Learn gently/);
  assert.match(html, /Translations/);
  assert.match(html, /Vocabulary/);
  assert.match(html, /Alphabets/);
  assert.match(html, /Radicals/);
  assert.match(html, /Your learning progress/);
  assert.doesNotMatch(html, /garden|sprout|bloom|plant|seed|taking root/i);
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /hikariMotion/);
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
  assert.match(html, /data-category="Food"/);
  assert.match(html, /data-category="Culture"/);

  const script = html.match(/<script>([\s\S]*)<\/script>/)?.[1];
  assert.ok(script, "inline game script is present");
  assert.doesNotThrow(() => new Function(script));
  await assert.rejects(access(new URL("../app/_sites-preview", projectRoot)));
});
