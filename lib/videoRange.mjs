import { VIDEO_SIZES } from "./videoSizes.mjs";

/** "bytes=a-b" → { start, end }, null when absent/unsupported, "bad" when unsatisfiable. */
export function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((header ?? "").trim());
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start > end || start >= size ? "bad" : { start, end };
}

/** Copy bytes start..end into `writable`. A dropped connection (every seek does it) just ends the copy. */
async function copyRange(body, writable, start, end) {
  const reader = body.getReader();
  const writer = writable.getWriter();
  // These reject on their own when the visitor leaves; unhandled they surface as worker errors.
  reader.closed.catch(() => {});
  writer.closed.catch(() => {});
  try {
    for (let at = 0; at <= end; ) {
      const { done, value } = await reader.read();
      if (done) break;
      const from = Math.max(0, start - at);
      const to = Math.min(value.byteLength, end + 1 - at);
      at += value.byteLength;
      if (from < to) await writer.write(value.subarray(from, to));
    }
    await writer.close();
  } catch {
    await writer.abort().catch(() => {});
  }
  await reader.cancel().catch(() => {});
}

/** Workers only sends Content-Length for a stream of known size (Node, in the check script, has no such class). */
const lengthStream = (length) => (typeof FixedLengthStream === "undefined" ? new TransformStream() : new FixedLengthStream(length));

/** Stream with a declared length. Browsers drop the connection on every seek: that is not an error. */
function fixedLength(body, length) {
  const { readable, writable } = lengthStream(length);
  body.pipeTo(writable).catch(() => {});
  return readable;
}

/**
 * Entry used by worker.mjs. Cloudflare slices films itself from the edge cache
 * (cache.match honours Range): no CPU time of ours, and a visitor who seeks or
 * leaves does not raise worker errors, which a stream copied in JS does.
 * The first request in a region fills the cache, then reads from it.
 * serveVideo stays as the fallback when the cache does not keep the file.
 */
export async function serveCachedVideo(request, assets, cache) {
  const url = new URL(request.url);
  const size = VIDEO_SIZES[url.pathname];
  if (!size || request.method !== "GET") return serveVideo(request, assets);
  const key = url.origin + url.pathname;
  const range = request.headers.get("range");
  const lookup = () => cache.match(new Request(key, { headers: range ? { Range: range } : {} }));
  try {
    const hit = await lookup();
    if (hit) return hit;
    const full = await serveVideo(new Request(key), assets);
    if (full.status === 200) {
      const headers = new Headers(full.headers);
      headers.set("Content-Length", String(size));
      await cache.put(key, new Response(fixedLength(full.body, size), { status: 200, headers }));
      const filled = await lookup();
      if (filled) return filled;
    }
  } catch {
    // fall through to the direct copy
  }
  return serveVideo(request, assets);
}

/** Static video with HTTP range support. `assets` is the ASSETS binding. */
export async function serveVideo(request, assets) {
  const isGet = request.method === "GET";
  if (!isGet && request.method !== "HEAD") return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });

  const range = request.headers.get("range");
  // Ask for the whole file: with a Range header the asset server would still send it all.
  const conditional = !range && request.headers.get("if-none-match");
  const file = await assets.fetch(
    new Request(request.url, { headers: conditional ? { "If-None-Match": conditional } : {} }),
  );
  if (file.status !== 200) return file;

  const headers = new Headers(file.headers);
  headers.set("Accept-Ranges", "bytes");
  // File names carry a version (-v1), so they never change once published.
  if (/-v\d+\.\w+$/.test(new URL(request.url).pathname)) headers.set("Cache-Control", "public, max-age=31536000, immutable");

  const size = Number(file.headers.get("content-length")) || VIDEO_SIZES[new URL(request.url).pathname] || 0;
  const wanted = size ? parseRange(range, size) : null;
  if (wanted === "bad") {
    await file.body?.cancel();
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" } });
  }
  if (!wanted) {
    if (!isGet) await file.body?.cancel();
    return new Response(isGet ? file.body : null, { status: 200, headers });
  }

  const { start, end } = wanted;
  const length = end - start + 1;
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(length));
  if (!isGet) {
    await file.body?.cancel();
    return new Response(null, { status: 206, headers });
  }
  if (start === 0 && end === size - 1) return new Response(fixedLength(file.body, length), { status: 206, headers });
  const { readable, writable } = lengthStream(length);
  void copyRange(file.body, writable, start, end);
  return new Response(readable, { status: 206, headers });
}
