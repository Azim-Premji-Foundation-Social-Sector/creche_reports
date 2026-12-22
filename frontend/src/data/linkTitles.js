// Shows a linked record by its title (the target doctype's title_field)
// instead of its record ID, wherever a Link value is displayed read-only:
// list cells, mobile cards, child-table rows. (The Link field control
// itself already does this via its own dropdown.)
//
// Titles are fetched in batches per doctype (frappe.client.get_list against
// the linked doctype) and cached for the page's lifetime in a reactive map,
// so any render that reads linkTitle() updates by itself once the batch
// lands. Until then - or when a record has no title - the ID is shown.
import { reactive } from "vue";
import { fetchV2 } from "@/composables/useApiV2";

const titles = reactive({});
const keyOf = (doctype, name) => `${doctype}\u0000${name}`;

export function linkTitle(doctype, name) {
	if (!doctype || !name) return name;
	return titles[keyOf(doctype, name)] || name;
}

export function isTitledLink(field) {
	// Users keep their own hover-card display, so they're left alone.
	return field?.fieldtype === "Link" && !!field.options && field.options !== "User";
}

async function ensureLinkTitles(doctype, names) {
	const missing = [
		...new Set(
			names.filter((n) => typeof n === "string" && n && !(keyOf(doctype, n) in titles))
		),
	];
	if (!missing.length) return;
	missing.forEach((n) => (titles[keyOf(doctype, n)] = ""));
	try {
		// One v2 call (title_field lookup + permitted get_list, server-side)
		// instead of two chained frappe.client.get_list round trips. An empty
		// result means the doctype has no title field: show the name itself.
		const map =
			(await fetchV2("creche_reports.api.common.get_link_titles", {
				doctype,
				names: missing,
			})) || {};
		const untitled = !Object.keys(map).length;
		missing.forEach((n) => (titles[keyOf(doctype, n)] = map[n] || (untitled ? n : "")));
	} catch {
		// Leave the cached '' (shows the raw name) rather than retrying on every render.
	}
}

export function ensureTitlesForRows(rows, fields) {
	const byDoctype = {};
	for (const field of fields) {
		if (!isTitledLink(field)) continue;
		for (const row of rows || []) {
			const value = row?.[field.fieldname];
			if (value) (byDoctype[field.options] ||= []).push(value);
		}
	}
	return Promise.all(
		Object.entries(byDoctype).map(([doctype, names]) => ensureLinkTitles(doctype, names))
	);
}

// One Link value's title (LinkField's closed state). Calls made in the same
// tick for one doctype are batched into a single request.
const pendingByDoctype = new Map();
export function ensureLinkTitle(doctype, name) {
	if (!doctype || !name || keyOf(doctype, name) in titles) return;
	let batch = pendingByDoctype.get(doctype);
	if (!batch) {
		batch = new Set();
		pendingByDoctype.set(doctype, batch);
		queueMicrotask(() => {
			pendingByDoctype.delete(doctype);
			ensureLinkTitles(doctype, [...batch]);
		});
	}
	batch.add(name);
}
