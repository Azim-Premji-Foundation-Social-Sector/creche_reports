frappe.listview_settings["Creche Disbursement"] = {
	onload: function (listview) {
		creche_default_active_filter(listview, "budget_status");
	},
};

// Partner users (Creche Partner role, not Finance Head/System Manager) open
// this list on Active budgets only; they can still change the filter to see
// Closed ones (read-only for them - see api/partner_access.py).
function creche_default_active_filter(listview, fieldname) {
	const is_partner =
		frappe.user.has_role("Creche Partner") &&
		!frappe.user.has_role("System Manager") &&
		!frappe.user.has_role("Creche Finance Head");
	if (!is_partner || Object.keys(frappe.route_options || {}).length) return;
	setTimeout(function () {
		if (!listview.filter_area.filter_list.get_filters().length) {
			listview.filter_area.add([[listview.doctype, fieldname, "=", "Active"]]);
		}
	}, 0);
}
