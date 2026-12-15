import { ref } from "vue";
import { refreshCsrfToken } from "@/composables/useCsrfToken";

// Frappe Flow's launcher (frappe/flow/launcher.py) adds its script to
// /creche-reports pages only for users who may use Flow, once Flow is set up,
// and the script defines window.flow. So window.flow existing is the
// permission check: no Flow button shows for anyone else. The script is
// deferred, so check again once the page has loaded.
export const flowAvailable = ref(false);

function detect() {
	flowAvailable.value = typeof window !== "undefined" && !!window.flow;
}
detect();
if (typeof window !== "undefined") {
	window.addEventListener("load", detect);
	setTimeout(detect, 1500);
}

// Flow's own side panel, used as Flow ships it (Ctrl/Cmd+I toggles it too).
export async function openFlow() {
	await refreshCsrfToken();
	window.flow?.toggle();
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
