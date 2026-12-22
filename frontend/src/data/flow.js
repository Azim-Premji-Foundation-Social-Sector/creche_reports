import { ref } from "vue";
import { refreshCsrfToken } from "@/composables/useCsrfToken";

// Frappe Flow's launcher (frappe/flow/launcher.py) adds its script to
// /creche-reports pages only for users who may use Flow, once Flow is set up,
// and the script defines window.flow. So window.flow existing is the
// permission check: no Flow button shows for anyone else. The script is
// deferred and can finish loading late (slow network, Flow server just
// started), so keep checking for a while instead of only once at load.
export const flowAvailable = ref(false);
// Whether Flow's panel is open, for the navbar button's pressed state.
export const flowOpen = ref(false);

function detect() {
	flowAvailable.value = typeof window !== "undefined" && !!window.flow;
	return flowAvailable.value;
}
if (typeof window !== "undefined" && !detect()) {
	window.addEventListener("load", detect);
	let tries = 0;
	const poll = setInterval(() => {
		if (detect() || ++tries >= 30) clearInterval(poll);
	}, 1000);
}

// Flow's own side panel, used as Flow ships it (Ctrl/Cmd+I toggles it too).
// Closing is immediate. Opening refreshes the CSRF token first (the chat reads
// it when it starts), but waits at most 800ms for it so a slow network never
// makes the button feel dead; the token is also refreshed on load and focus.
export async function openFlow() {
	if (!window.flow) return;
	if (!flowPanelOpen()) {
		await Promise.race([refreshCsrfToken(), new Promise((r) => setTimeout(r, 800))]);
		if (flowPanelOpen()) return; // opened meanwhile (e.g. Ctrl/Cmd+I)
	}
	window.flow.toggle();
}

// Flow's launcher has no click-outside behaviour and only exposes toggle()/open(),
// so close it ourselves: a press anywhere on the page outside the panel minimizes
// it. Open state is read from the launcher's own element (<flow-launcher>, open
// shadow root; its .panel is `inert` while minimized). The chat is slotted into
// that element, so presses inside the chat have it in their composed path. Our
// Flow buttons (data-flow-button) toggle on their own click and are skipped, as
// are page dialogs/menus (e.g. a confirm the chat raised) to be safe.
function flowPanelOpen() {
	const panel = document.querySelector("flow-launcher")?.shadowRoot?.querySelector(".panel");
	return !!panel && !panel.inert;
}

// Keep flowOpen in step with the panel, however it was toggled (our buttons,
// Ctrl/Cmd+I, Flow's own close button): watch its `inert` attribute inside the
// launcher's shadow root. The launcher element can be added after load, so wait
// for it on <body> first.
// Flow docks its panel full-height on the right and pushes the page aside; we
// show it as a side panel that slides OVER the page instead (user's request):
// flush right, from under the navbar (so Ask Flow, theme and profile stay
// usable) to the bottom, with a shadow on its page side; index.css cancels the
// room Flow makes beside it. The launcher sets --left/--top/--width/--height
// inline on .panel, so these rules override position and height but keep
// --width (its left-edge drag still resizes it) and Flow's own slide from the
// right. Phones keep Flow's full screen.
const POPUP_STYLE = `
@media (min-width: 640px) {
	.panel {
		left: auto !important;
		right: 0;
		top: 3.25rem !important;
		height: calc(100vh - 3.25rem) !important;
	}
	.window {
		border-width: 0 0 0 1px !important;
		border-color: var(--outline-gray-2, rgba(128, 128, 128, 0.25)) !important;
		box-shadow: -12px 0 32px -8px rgba(0, 0, 0, 0.16), -2px 0 6px -2px rgba(0, 0, 0, 0.06) !important;
	}
	.panel[inert] .window { box-shadow: none !important; }
}`;

function watchFlowPanel() {
	const host = document.querySelector("flow-launcher");
	if (!host?.shadowRoot) return false;
	if (!host.shadowRoot.querySelector("style[data-creche-popup]")) {
		const style = document.createElement("style");
		style.dataset.crechePopup = "";
		style.textContent = POPUP_STYLE;
		host.shadowRoot.append(style);
	}
	const sync = () => (flowOpen.value = flowPanelOpen());
	new MutationObserver(sync).observe(host.shadowRoot, {
		subtree: true,
		childList: true,
		attributes: true,
		attributeFilter: ["inert"],
	});
	sync();
	return true;
}

if (typeof window !== "undefined" && typeof MutationObserver !== "undefined") {
	const start = () => {
		if (watchFlowPanel()) return;
		const bodyObserver = new MutationObserver(() => {
			if (watchFlowPanel()) bodyObserver.disconnect();
		});
		bodyObserver.observe(document.body, { childList: true, subtree: true });
		setTimeout(() => bodyObserver.disconnect(), 60000);
	};
	if (document.body) start();
	else window.addEventListener("DOMContentLoaded", start);
}

if (typeof window !== "undefined") {
	document.addEventListener(
		"pointerdown",
		(event) => {
			if (event.button !== 0 || !window.flow || !flowPanelOpen()) return;
			const path = event.composedPath();
			const host = document.querySelector("flow-launcher");
			if (path.includes(host)) return;
			const target = path[0];
			if (
				target?.closest?.(
					"[data-flow-button], [data-flow-toggle], [role=dialog], [role=menu]"
				)
			)
				return;
			window.flow.toggle();
		},
		true
	);
}

// Flow's panel reads window.csrf_token once, when it first opens. That value is
// stamped at page load and can be stale (service-worker-cached shell, restart,
// new login), which Flow reports as "could not start: Invalid Request". Refresh
// it up front, and again whenever the tab regains focus, so Ctrl/Cmd+I works too.
if (typeof window !== "undefined") {
	refreshCsrfToken();
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "visible") refreshCsrfToken();
	});
}
