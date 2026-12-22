import frappe
import frappe.sessions


def update_website_context(context):
	"""Add per-session boot values to the Creche Reports page.

	This must be an `update_website_context` hook, not `get_context` in
	www/creche-reports.py: Frappe runs the page's get_context first and the
	website-settings hook after it, and that hook REPLACES `context.boot`
	with the generic boot data - so anything the www module put in
	`context.boot` was silently dropped.

	- csrf_token: the generic website boot deliberately omits it.
	- site_name / socketio_port: Frappe Flow's side panel joins the
	  socket.io relay with them (namespace = site, port = this bench's
	  9003, not the default 9000). Without them it shows "Live updates are
	  unavailable for this conversation" and can only poll.
	"""
	path = getattr(frappe.local.request, "path", "") or ""
	if not path.startswith("/creche-reports"):
		return

	if context.boot is None:
		context.boot = {}
	context.boot["csrf_token"] = frappe.sessions.get_csrf_token()
	context.boot["site_name"] = frappe.local.site
	if "socketio_port" in frappe.conf:
		context.boot["socketio_port"] = frappe.conf.get("socketio_port")

	# - user / routable_doctypes: what the SPA's first navigation needs
	#   (data/session.js, data/doctypeRoutes.js). Sent with the page (it is
	#   no_cache, so per request) instead of costing two round trips before
	#   anything can render; the app still re-checks both in the background.
	if frappe.session.user != "Guest":
		from creche_reports.api.sidebar import get_routable_doctypes

		context.boot["user"] = frappe.session.user
		context.boot["routable_doctypes"] = get_routable_doctypes()
