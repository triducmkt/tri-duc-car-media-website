/**
 * Worker entry (wrangler.jsonc → main). Everything goes to the OpenNext worker
 * except /video/*, which is answered here so byte ranges work.
 *
 * Why: Workers static assets answer `Range: bytes=0-1` with a full 200. iOS
 * Safari refuses to play a <video> from a server that does that. wrangler.jsonc
 * → assets.run_worker_first sends only /video/* through this file.
 */
import openNext from "./.open-next/worker.js";
import { serveCachedVideo } from "./lib/videoRange.mjs";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const worker = {
  fetch(request, env, ctx) {
    if (new URL(request.url).pathname.startsWith("/video/")) {
      return serveCachedVideo(request, env.ASSETS, caches.default);
    }
    return openNext.fetch(request, env, ctx);
  },
};

export default worker;
