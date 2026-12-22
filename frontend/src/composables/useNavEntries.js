import { computed } from "vue";
import { useRoute } from "vue-router";
import navIcon from "@/components/navIcon";
import { sidebarItemsResource } from "@/data/sidebarItems";

// get_sidebar_items() leaves have `doctype: null` for a built-in page (set via
// the Sidebar Item's Page select, see api/sidebar.py's CUSTOM_PAGES). Those
// pages have their own named route in router.js rather than the generic
// :doctypeRoute one, so the backend's route slug maps to that name here. Kept in
// sync with useGlobalSearch.js's own copy.
const NAMED_ROUTE_BY_SLUG = {
	dashboard: "Dashboard",
	"budget-import-template": "BudgetImportTemplate",
	"utilisation-import-template": "UtilisationImportTemplate",
	"budget-utilisation-report": "BudgetUtilisationReport",
};

/**
 * The signed-in user's navigation, built from the "Creche Sidebar Item" list
 * (sequence_id order, already role-filtered server-side), plus the module the
 * current page belongs to.
 *
 * Layout follows Budget MIS: a group is a "module". Inside one, the sidebar
 * shows only that module's items; on any page outside a module (Dashboard,
 * Budget Utilisation Report, ...) there is no sidebar and the top bar's
 * Modules menu is the way in.
 */
export function useNavEntries() {
	const route = useRoute();

	function toNavItem(entry) {
		const namedRoute = NAMED_ROUTE_BY_SLUG[entry.route];
		return {
			label: entry.label,
			iconName: entry.icon || "file-text",
			icon: navIcon(entry.icon || "file-text"),
			to: namedRoute
				? { name: namedRoute }
				: { name: "DoctypeList", params: { doctypeRoute: entry.route } },
			isActive: namedRoute
				? route.name === namedRoute
				: !!currentSlug() && currentSlug() === entry.route,
		};
	}

	// The list slug the current page belongs to. The guided Data Import page
	// (/data-import/new, /data-import/<name>) has its own routes with no
	// :doctypeRoute, but it is still the Data Import list's form.
	function currentSlug() {
		if (route.name === "DataImportNew" || route.name === "DataImportView")
			return "data-import";
		return route.params.doctypeRoute;
	}

	// One list, leaves and groups interleaved in sequence_id order.
	const navEntries = computed(() =>
		(sidebarItemsResource.data || []).map((item) => {
			if (!item.is_group) return { kind: "leaf", ...toNavItem(item) };
			const items = item.children.map(toNavItem);
			return {
				kind: "group",
				label: item.label,
				iconName: item.icon || "folder",
				icon: navIcon(item.icon || "folder"),
				items,
				isActive: items.some((i) => i.isActive),
			};
		})
	);

	// The module (group) holding the current page, or null outside every module.
	const activeModule = computed(
		() => navEntries.value.find((e) => e.kind === "group" && e.isActive) || null
	);

	return { navEntries, activeModule };
}
