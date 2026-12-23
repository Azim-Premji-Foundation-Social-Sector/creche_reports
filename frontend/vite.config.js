import fs from "fs";
import path from "path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import frappeui from "frappe-ui/vite";
import Components from "unplugin-vue-components/vite";
import { VitePWA } from "vite-plugin-pwa";

// district-map chunks are named after the state SVGs
const STATE_CHUNKS = fs
	.readdirSync(path.resolve(__dirname, "src/assets/district-maps"))
	.filter((f) => f.endsWith(".svg"))
	.map((f) => f.replace(/\.svg$/, ""));

export default defineConfig({
	plugins: [
		frappeui({
			frontendRoute: "/creche-reports",
			// no source maps in the shipped build
			buildConfig: {
				sourcemap: false,
				indexHtmlPath: "../creche_reports/www/creche-reports.html",
			},
		}),
		vue(),
		Components({
			dirs: ["src/components", "src/pages"],
			dts: false,
		}),
		// frappeui's own buildConfig plugin (above) sets `base` to
		// /assets/creche_reports/frontend/ in production, but the app itself
		// only ever runs under /creche-reports/* - a different URL path
		// entirely. A service worker's scope can never exceed the directory
		// it's actually served from, so this one cannot control navigation to
		// the app's real pages (that would need a backend route serving the SW
		// file from under /creche-reports/ with a Service-Worker-Allowed
		// header - deliberately not worth the custom low-level plumbing for an
		// internal desk tool). What it CAN do, within its real
		// /assets/creche_reports/frontend/ scope: precache every build asset
		// (JS/CSS chunks, icons, manifest, and - per the workbox config below -
		// fonts) so a repeat visit's assets load from cache instead of the
		// network, and survive a brief connectivity blip. Combined with the web
		// app manifest, this still gives a home-screen icon and standalone
		// window too. registerType: 'autoUpdate' means a new deployed build
		// replaces the cached one on next load without the user needing to
		// manually clear anything.
		VitePWA({
			registerType: "autoUpdate",
			// Registered by src/data/pwa.js from creche_reports/pwa.py instead,
			// so the worker can control /creche-reports/ (see the comment above).
			injectRegister: false,
			manifestFilename: "manifest.webmanifest",
			// The plugin would also add the manifest and its icons as RELATIVE
			// precache URLs (resolved against /api/method/ -> 404, and one failed
			// precache URL fails the whole install). globPatterns already picks
			// up the same files with absolute URLs, so drop the plugin's copies.
			includeManifestIcons: false,
			integration: {
				beforeBuildServiceWorker(options) {
					options.workbox.additionalManifestEntries = [];
				},
			},
			workbox: {
				// Default globPatterns misses font files, so the ~550KB Inter
				// variable-font pair (regular + italic) was refetched over the
				// network on every first visit per browser profile instead of
				// being precached like every other build asset already is.
				globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest,woff,woff2}"],
				// A stale service worker left serving assets from a build that no
				// longer exists on disk (the previous deploy's JS/CSS chunk
				// filenames are content-hashed, so old ones are deleted on each
				// build) would otherwise keep accumulating in the Cache Storage
				// quota indefinitely across deploys.
				cleanupOutdatedCaches: true,
				skipWaiting: true,
				clientsClaim: true,
				// The worker is served from /api/method/..., so precache URLs
				// must be absolute and the Workbox runtime inlined (no
				// importScripts of a file next to it).
				modifyURLPrefix: { "": "/assets/creche_reports/frontend/" },
				inlineWorkboxRuntime: true,
				// Pages always come from the network (their HTML carries the
				// session's csrf token and boot data, so a cached copy would be
				// stale); with no connection, the offline page instead.
				navigateFallback: null,
				runtimeCaching: [
					{
						urlPattern: ({ request }) => request.mode === "navigate",
						handler: "NetworkOnly",
						options: {
							precacheFallback: {
								fallbackURL: "/assets/creche_reports/frontend/offline.html",
							},
						},
					},
				],
				// (User Guide screenshots are .webp, which globPatterns leaves
				// out on purpose: ~1 MB that only the guide page needs.)
				// Rarely-used chunks are fetched on demand instead of being
				// downloaded up front on a first visit: the per-state district
				// and block maps (one chunk per state) and the ~1 MB
				// rich-text editor chunk (editor-*.js, only forms with a Text
				// Editor field load it).
				globIgnores: [
					"**/assets/editor-*.js",
					"**/assets/icon-nodes-*.js",
					...STATE_CHUNKS.map((s) => `**/assets/${s}-*.js`),
					"**/assets/blocks-*.js",
				],
			},
			manifest: {
				name: "Creche Finance Reports",
				short_name: "Creche Reports",
				description:
					"Budgets, disbursement and utilisation reporting for Azim Premji Foundation creche partners.",
				id: "/creche-reports/",
				start_url: "/creche-reports/home",
				scope: "/creche-reports/",
				display: "standalone",
				background_color: "#ffffff",
				theme_color: "#ffffff",
				icons: [
					{
						src: "pwa-icons/icon-192.png",
						sizes: "192x192",
						type: "image/png",
						purpose: "maskable",
					},
					{
						src: "pwa-icons/icon-512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "maskable",
					},
					{
						src: "pwa-icons/icon-any-192.png",
						sizes: "192x192",
						type: "image/png",
						purpose: "any",
					},
					{
						src: "pwa-icons/icon-any-512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "any",
					},
				],
			},
		}),
	],
	build: {
		rollupOptions: {
			output: {
				// The lazily loaded TipTap/ProseMirror chunk gets a stable name
				// (it was "index-*" or "LinkField-*", depending on the build) so
				// the PWA precache can leave it out.
				chunkFileNames: (chunk) =>
					chunk.moduleIds.some((id) => id.includes("/node_modules/@tiptap/core/"))
						? "assets/editor-[hash].js"
						: "assets/[name]-[hash].js",
			},
		},
	},
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "src"),
			// ~15 kB subset instead of all of feather-icons (~157 kB) in the
			// chunk every page loads - see src/shims/feather-icons.js
			"feather-icons": path.resolve(__dirname, "src/shims/feather-icons.js"),
		},
	},
});
