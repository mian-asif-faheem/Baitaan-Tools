import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";
import sitemap from "@astrojs/sitemap";
import { lastmod } from "../../scripts/lastmod.mjs";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://ar.baitaandessigns.com",
  integrations: [preact(), sitemap({
      // 404s, and the English about/contact/privacy/terms copies (noindex, see BaseLayout).
      filter: (page) => !/\/404\/?$|\/en\/(about|acerca|sobre|contact|contacto|contato|privacy|privacidad|privacidade|terms|terminos|termos)\/?$/.test(page),
      serialize: (item) => ({ ...item, lastmod: lastmod("ar", item.url) }),
    })],
  vite: { plugins: [tailwindcss()] },
});
