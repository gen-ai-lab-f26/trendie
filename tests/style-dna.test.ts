// Run: deno test --allow-env --import-map tests/import_map.json tests/
import { deepStrictEqual as assertEquals, throws as assertThrows } from "node:assert";
(globalThis as any).__TRENDIE_TEST__ = true;
const { boardToRss, imagesFromRss, parseDna, isShortLink } = await import("../supabase/functions/style-dna/index.ts");

Deno.test("board links become RSS feeds", () => {
  assertEquals(boardToRss("https://www.pinterest.com/bhoomika/fall-fits/"), "https://www.pinterest.com/bhoomika/fall-fits.rss");
  assertEquals(boardToRss("https://pinterest.com/bhoomika/fall-fits"), "https://www.pinterest.com/bhoomika/fall-fits.rss");
  assertEquals(boardToRss("https://www.pinterest.co.uk/bhoomika/fall-fits/"), "https://www.pinterest.com/bhoomika/fall-fits.rss");
  assertEquals(boardToRss("https://www.pinterest.com/bhoomika/"), null);          // profile, not a board
  assertEquals(boardToRss("https://www.pinterest.com/pin/12345/"), null);         // single pin
  assertEquals(boardToRss("https://pin.it/abc123"), null);                        // short link (expanded first, see isShortLink)
  assertEquals(boardToRss("https://evil.com/bhoomika/fall-fits"), null);          // not pinterest
  assertEquals(boardToRss("not a url"), null);
});

Deno.test("pin images are pulled out of an RSS feed and upsized", () => {
  const xml = `<rss><channel>
    <item><description>&lt;a href="/pin/1/"&gt;&lt;img src="https://i.pinimg.com/236x/aa/bb/cc/one.jpg"&gt;&lt;/a&gt;</description></item>
    <item><description><![CDATA[<img src="https://i.pinimg.com/236x/dd/ee/ff/two.png">]]></description></item>
    <item><description><![CDATA[<img src="https://i.pinimg.com/236x/dd/ee/ff/two.png">]]></description></item>
    <item><description><![CDATA[<img src="https://example.com/not-a-pin.jpg">]]></description></item>
  </channel></rss>`;
  assertEquals(imagesFromRss(xml), ["https://i.pinimg.com/564x/aa/bb/cc/one.jpg", "https://i.pinimg.com/564x/dd/ee/ff/two.png"]);
  assertEquals(imagesFromRss(xml, 1).length, 1);
  assertEquals(imagesFromRss("<rss></rss>"), []);
});

Deno.test("Claude's answer is parsed even with extra text around the JSON", () => {
  const dna = parseDna('Here you go!\n```json\n{"summary":"Totally Cher.","aesthetics":["90s Minimal"],"search_keywords":["Suede","baby tee"],"colors":"brown"}\n```');
  assertEquals(dna.summary, "Totally Cher.");
  assertEquals(dna.aesthetics, ["90s minimal"]);
  assertEquals(dna.search_keywords, ["suede", "baby tee"]);
  assertEquals(dna.colors, []); // wrong type gets dropped, not crash
});

Deno.test("garbage answers are rejected instead of saved", () => {
  assertThrows(() => parseDna("sorry I can't do that"));
  assertThrows(() => parseDna('{"summary":"","search_keywords":[]}'));
});

Deno.test("pin.it share links are recognized so they can be expanded", () => {
  assertEquals(isShortLink("https://pin.it/abc123"), true);
  assertEquals(isShortLink("  https://www.pin.it/abc123 "), true);
  assertEquals(isShortLink("https://www.pinterest.com/me/board/"), false);
  assertEquals(isShortLink("https://evilpin.it/x"), false);
  assertEquals(isShortLink("not a link"), false);
});
