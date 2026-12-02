// Runs after `react-router build`.
// Cloudflare Pages serves 404.html (with status 404) for paths that have no file. Without one
// it treats the site as a single-page app and serves `/` for every unknown path, so typos and
// dead links would land on the home page with status 200. React Router's SPA fallback page
// boots the client router, which then renders the 404 route for the actual URL.
import { copyFile } from "node:fs/promises";

const OUT = "build/client";
await copyFile(`${OUT}/__spa-fallback.html`, `${OUT}/404.html`);
console.log("postbuild: wrote 404.html from the SPA fallback");
