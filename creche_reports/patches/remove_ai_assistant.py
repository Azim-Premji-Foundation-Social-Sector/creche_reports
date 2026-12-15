import frappe


def execute():
	"""The custom AI assistant was removed in favour of Frappe Assistant Core
	(MCP). Drop its doctypes and the leftover API key."""
	for dt in ("AI Data Policy Field", "AI Data Policy", "AI Guide Instruction", "AI Guide Section"):
		if frappe.db.exists("DocType", dt):
			frappe.delete_doc("DocType", dt, force=True, ignore_missing=True)
	frappe.db.delete("__Auth", {"doctype": "App Setting", "fieldname": "ai_api_key"})
	frappe.db.delete("Singles", {"doctype": "App Setting", "field": ("like", "ai_%")})
