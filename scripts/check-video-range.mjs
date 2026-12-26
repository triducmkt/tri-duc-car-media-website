// node scripts/check-video-range.mjs : kiểm lib/videoRange.mjs với file phim thật (iPhone cần 206)
import { readFileSync, readdirSync, statSync } from "node:fs";
import { serveVideo } from "../lib/videoRange.mjs";
import { VIDEO_SIZES } from "../lib/videoSizes.mjs";
const buf = readFileSync(new URL("../public/video/hero-film-ngang-v1.mp4", import.meta.url)), n = buf.length;
const assets = { fetch: async () => new Response(new ReadableStream({ start(c) { for (let i = 0; i < n; i += 65536) c.enqueue(new Uint8Array(buf.subarray(i, i + 65536))); c.close(); } }), { headers: { "content-type": "video/mp4", etag: '"x"' } }) };
const get = async (range, method = "GET") => { const r = await serveVideo(new Request("https://x/video/hero-film-ngang-v1.mp4", { method, headers: range ? { range } : {} }), assets); return [r, Buffer.from(await r.arrayBuffer())]; };
let bad = 0;
const ok = (name, c) => { console.log(c ? "✓" : "✗", name); if (!c) bad++; };
for (const [h, s, e] of [["bytes=0-1", 0, 1], ["bytes=0-", 0, n - 1], ["bytes=65530-65545", 65530, 65545], [`bytes=${n - 100}-`, n - 100, n - 1], ["bytes=-500", n - 500, n - 1], [`bytes=1000000-${n + 9}`, 1e6, n - 1]]) {
  const [r, b] = await get(h);
  ok(h, r.status === 206 && r.headers.get("content-range") === `bytes ${s}-${e}/${n}` && r.headers.get("content-length") === String(e - s + 1) && b.equals(buf.subarray(s, e + 1)));
}
let [r, b] = await get();
ok("không Range → 200 đủ file", r.status === 200 && b.length === n && r.headers.get("accept-ranges") === "bytes");
[r] = await get(`bytes=${n}-`); ok("vượt cuối file → 416", r.status === 416);
[r, b] = await get("bytes=0-99", "HEAD"); ok("HEAD → 206 không thân", r.status === 206 && !b.length);
[r] = await get(null, "POST"); ok("POST → 405", r.status === 405);
const dir = new URL("../public/video/", import.meta.url);
for (const f of readdirSync(dir).filter((x) => /-v\d+\.mp4$/.test(x))) ok(`dung lượng ${f}`, statSync(new URL(f, dir)).size === VIDEO_SIZES[`/video/${f}`]);
process.exit(bad ? 1 : 0);
