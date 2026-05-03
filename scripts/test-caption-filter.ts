// Smoke-tests buildDrawtextFilter / buildCaptionFilterChain without ffmpeg.
// Run: npx --yes tsx scripts/test-caption-filter.ts

import {
  buildDrawtextFilter,
  buildCaptionFilterChain,
  DEFAULT_CAPTION_STYLE,
} from "../lib/captions";

const style = { ...DEFAULT_CAPTION_STYLE, fontPath: "/tmp/font.ttf" };

const single = buildDrawtextFilter(
  { text: "THE HEIR WALKS ALONE", startTime: 1.0, endTime: 4.0 },
  style,
);
console.log("--- single ---");
console.log(single);

const chain = buildCaptionFilterChain(
  [
    { text: "THE HEIR WALKS ALONE", startTime: 1.0, endTime: 4.0 },
    { text: "HOUSE VALE FALLS", startTime: 7.5, endTime: 10.5 },
    { text: "Quote: 'risk' & 50%", startTime: 12, endTime: 14 },
  ],
  style,
);
console.log("\n--- chain ---");
console.log(chain);

const checks: Array<[string, boolean]> = [
  ["fontcolor amber", single.includes("fontcolor=0xF2C879")],
  ["fontsize 44", single.includes("fontsize=44")],
  ["box plate", single.includes("boxcolor=0x0a0510@0.65")],
  ["box border 28", single.includes("boxborderw=28")],
  ["enable between", single.includes("enable='between(t,1.0,4.0)'")],
  ["alpha piecewise", single.includes("alpha='if(lt(t,")],
  ["chain has 3 drawtexts", (chain.match(/drawtext=/g) || []).length === 3],
  ["escape colon in text", chain.includes("Quote\\:")],
  ["escape percent", chain.includes("50\\%")],
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed += 1;
}
process.exit(failed === 0 ? 0 : 1);
