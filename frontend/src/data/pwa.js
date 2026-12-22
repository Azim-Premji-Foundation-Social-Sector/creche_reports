import { ref } from "vue";

// Installable app (PWA). The service worker is served by
// creche_reports/pwa.py so it can control /creche-reports/ (see that file).

const SW_URL = "/api/method/creche_reports.pwa.service_worker";
const SW_SCOPE = "/creche-reports/";
// The first, assets-only worker (registered from /assets/creche_reports/
// frontend/sw.js); it could never control a page, so drop it.
const OLD_SCOPE = "/assets/creche_reports/frontend/";

export function registerServiceWorker() {
	if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
	const register = () => {
		navigator.serviceWorker
			.getRegistrations()
			.then((regs) =>
				regs.filter((r) => r.scope.includes(OLD_SCOPE)).forEach((r) => r.unregister())
			)
			.catch(() => {});
		navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE }).catch((error) => {
			console.warn("Service worker registration failed", error);
		});
	};
	// After first paint, so it never competes with the page's own loading. The
	// load event can already be past by the time this module runs.
	if (document.readyState === "complete") register();
	else window.addEventListener("load", register, { once: true });
}

// Running as the installed app (home screen), not in a browser tab.
export const isStandalone = ref(
	window.matchMedia?.("(display-mode: standalone)").matches ||
		window.navigator.standalone === true
);

// iPhone/iPad Safari has no install prompt: people add it from the Share menu.
// (iPadOS reports itself as a Mac; a touch screen tells them apart.)
export const isIOS =
	/iphone|ipad|ipod/i.test(navigator.userAgent) ||
	(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// Chrome/Edge/Samsung fire beforeinstallprompt when the app can be installed.
// Keep it so "Install app" can show the browser's own dialog later.
let deferredPrompt = null;
export const canPromptInstall = ref(false);

window.addEventListener("beforeinstallprompt", (event) => {
	event.preventDefault();
	deferredPrompt = event;
	canPromptInstall.value = true;
});
window.addEventListener("appinstalled", () => {
	deferredPrompt = null;
	canPromptInstall.value = false;
	isStandalone.value = true;
});

export async function promptInstall() {
	if (!deferredPrompt) return false;
	const event = deferredPrompt;
	deferredPrompt = null;
	canPromptInstall.value = false;
	event.prompt();
	const { outcome } = await event.userChoice;
	return outcome === "accepted";
}
