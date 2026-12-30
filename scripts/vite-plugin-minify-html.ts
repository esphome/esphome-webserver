import { minify, type Options } from "html-minifier-next";
import type { Plugin } from "vite";

/**
 * Minify the emitted index.html.
 *
 * Replaces vite-plugin-html, which is unmaintained and pulled in a large
 * dependency tree for the one feature used here.
 *
 * Order matters: this must run after vite-plugin-singlefile, because
 * removeAttributeQuotes rewrites `src="www.js"` to `src=www.js`, which the
 * singlefile inliner no longer matches. singlefile runs with order "post", so
 * this needs it too; the check below fails the build if a script or stylesheet
 * is still not in the page.
 */
export default function minifyHtml(options: Options = {}): Plugin {
  return {
    name: "esphome:minify-html",
    enforce: "post",
    apply: "build",
    generateBundle: {
      order: "post",
      async handler(_options, bundle) {
        const files = Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f));
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== "asset" || !chunk.fileName.endsWith(".html")) {
            continue;
          }
          const html = String(chunk.source);
          const missing = files.find((f) => html.includes(`/${f}"`));
          if (missing) {
            this.error(`${missing} is not inlined in ${chunk.fileName}`);
          }
          chunk.source = await minify(html, {
            collapseBooleanAttributes: true,
            collapseWhitespace: true,
            keepClosingSlash: true,
            minifyCSS: true,
            minifyURLs: true,
            removeAttributeQuotes: true,
            removeComments: true,
            removeDefaultTypeAttributes: true,
            removeEmptyAttributes: true,
            removeRedundantAttributes: true,
            useShortDoctype: true,
            ...options,
          });
        }
      },
    },
  };
}
