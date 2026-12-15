import frappe


def execute():
	"""Frappe v16.65 ships its own core "Sidebar Item" child doctype, which collides
	with this app's former "Sidebar Item" doctype (doctype names are global per site).
	The app's doctype is now "Creche Sidebar Item": move the old table and its rows
	across before model sync, so Frappe can create its own `tabSidebar Item`.

	Without this, migrate fails in Frappe's model sync with
	`(1054, "Unknown column 'parent' in 'INSERT INTO'")`: Frappe inserts child rows
	into the old table, which has no `parent` column.

	Runs pre-model-sync. Skips when `tabSidebar Item` is already Frappe's child
	table (it has a `parent` column) or nothing needs moving."""
	if frappe.db.table_exists("Sidebar Item", cached=False) and not frappe.db.has_column(
		"Sidebar Item", "parent"
	):
		if not frappe.db.table_exists("Creche Sidebar Item", cached=False):
			frappe.db.sql_ddl("RENAME TABLE `tabSidebar Item` TO `tabCreche Sidebar Item`")

		if frappe.db.table_exists("Sidebar Item Child", cached=False):
			frappe.db.sql(
				"UPDATE `tabSidebar Item Child` SET parenttype = 'Creche Sidebar Item' "
				"WHERE parenttype = 'Sidebar Item'"
			)

	# A migrate that failed with the error above has already imported Frappe's
	# "Sidebar Item" DocType and stored its migration hash, so the next model sync
	# would skip it and never create its table. Clear the hash to force a re-import.
	if not frappe.db.table_exists("Sidebar Item", cached=False) and frappe.db.exists(
		"DocType", "Sidebar Item"
	):
		frappe.db.set_value("DocType", "Sidebar Item", "migration_hash", None, update_modified=False)
		frappe.clear_cache(doctype="Sidebar Item")
