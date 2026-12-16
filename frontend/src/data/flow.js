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
export async function openFlow() {
	await refreshCsrfToken();
	window.flow?.toggle();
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
function watchFlowPanel() {
	const host = document.querySelector("flow-launcher");
	if (!host?.shadowRoot) return false;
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
