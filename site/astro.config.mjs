import { defineConfig } from "astro/config";

/** Where the page will live, SITE_URL when building: a shared link's picture needs its whole address. */
export default defineConfig({ site: process.env.SITE_URL });
