# The CSRF token below is per-session - if this page were cached (Frappe's
# default for website pages), the very first visitor's token would get
# baked into the cached HTML and served to every session afterward,
# defeating the whole point of a per-session token. frappe.www.desk sets
# the same flag for the same reason.
no_cache = 1


def get_context(context):
	"""Boot values (csrf_token, site_name, socketio_port) are added by the
	update_website_context hook in creche_reports/website_context.py - setting
	context.boot here has no effect, Frappe replaces it after this runs."""
	return context
