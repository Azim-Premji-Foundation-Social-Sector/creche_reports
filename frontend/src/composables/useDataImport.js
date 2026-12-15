// Thin client for Frappe core's Data Import machinery, used by DataImportPage.vue.
// Everything runs as the signed-in user under Frappe's own permission checks.
//
// Reads/writes use /api/v2 (JSON under `data`; never the legacy /api/method
// path for JSON, which this app's after_request hook may encrypt - see
// useApiV2.js). The template/error-file downloads return a raw file, so they go
// through /api/method (binary bodies are never encrypted), same as
// useImportTemplate.js.
import { refreshCsrfToken } from "@/composables/useCsrfToken";

const DI = "frappe.core.doctype.data_import.data_import";

function readError(body, fallback) {
	try {
		const first = body?._server_messages
			? JSON.parse(JSON.parse(body._server_messages)[0])
			: null;
		if (first?.message) return String(first.message).replace(/<[^>]+>/g, "");
	} catch {
		/* fall through */
	}
	const raw = body?._error_message || body?.message || body?.exception || fallback;
	return String(raw).replace(/<[^>]+>/g, "");
}

async function request(method, path, body) {
	if (method !== "GET") await refreshCsrfToken();
	const res = await fetch(`/api/v2/${path}`, {
		method,
		headers: {
			Accept: "application/json",
			"Content-Type": "application/json",
			"X-Frappe-CSRF-Token": window.csrf_token || "",
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	const json = await res.json().catch(() => null);
	if (!res.ok) throw new Error(readError(json, `Request failed (${res.status})`));
	return json?.data;
}

const enc = encodeURIComponent;
const call = (method, args) => request("POST", `method/${method}`, args);
const read = (method, params) => request("GET", `method/${method}?${new URLSearchParams(params)}`);

export const getImportableDoctypes = () =>
	read("creche_reports.api.data_import_page.get_importable_doctypes", {});
export const getImport = (name) => request("GET", `document/Data Import/${enc(name)}`);
export const createImport = (values) => request("POST", "document/Data Import", values);
export const updateImport = (name, values) =>
	request("PUT", `document/Data Import/${enc(name)}`, values);
export const getPreview = (name) => call(`${DI}.get_preview_from_template`, { data_import: name });
export const startImport = (name) => call(`${DI}.form_start_import`, { data_import: name });
export const stopImport = (name) => call(`${DI}.stop_data_import`, { doc_name: name });
export const getStatus = (name) => read(`${DI}.get_import_status`, { data_import_name: name });
export const getLogs = (name, status) =>
	call(`${DI}.get_import_logs`, { data_import: name, status });

export async function downloadFile(method, payload, fallbackName) {
	await refreshCsrfToken();
	const res = await fetch(`/api/method/${method}`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"X-Frappe-CSRF-Token": window.csrf_token || "",
		},
		body: JSON.stringify(payload),
	});
	if (!res.ok) throw new Error(readError(await res.json().catch(() => null), "Download failed"));
	const blob = await res.blob();
	const match = (res.headers.get("content-disposition") || "").match(
		/filename[^;=\n]*=(["']?)([^"'\n;]+)\1/
	);
	const url = URL.createObjectURL(blob);
	const a = Object.assign(document.createElement("a"), {
		href: url,
		download: match ? match[2] : fallbackName,
	});
	document.body.appendChild(a);
	a.click();
	a.remove();
	URL.revokeObjectURL(url);
}

export const downloadTemplate = (doctype, { fields, records, fileType }) =>
	downloadFile(
		`${DI}.download_template`,
		{ doctype, export_fields: fields, export_records: records, file_type: fileType },
		`${doctype}.${fileType === "Excel" ? "xlsx" : "csv"}`
	);
export const downloadErroredRows = (name) =>
	downloadFile(
		`${DI}.download_errored_template`,
		{ data_import_name: name },
		`${name}-errors.csv`
	);
