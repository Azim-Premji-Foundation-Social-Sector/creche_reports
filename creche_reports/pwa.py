"""Serves the PWA service worker so it can control the app's own pages.

The built worker lives at /assets/creche_reports/frontend/sw.js, and a worker
can only control pages at or below the folder it is served from - the
/assets/ folder, never /creche-reports/*. Served from here with a
Service-Worker-Allowed header it may take the /creche-reports/ scope (see
registerServiceWorker in frontend/src/data/pwa.js). Kept out of
creche_reports.api so utils/response_crypto.py never touches it.
"""

import frappe
from werkzeug.wrappers import Response

SCOPE = "/creche-reports/"


# Guest on purpose: the worker is static build output with no user data, and
# the login page registers it before anyone signs in.
# (semgrep guest-whitelisted-method)
@frappe.whitelist(allow_guest=True, methods=["GET"])  # nosemgrep
def service_worker():
	path = frappe.get_app_path("creche_reports", "public", "frontend", "sw.js")
	try:
		# A constant path inside the app; nothing from the request reaches it
		# (semgrep frappe-security-file-traversal).
		with open(path, "rb") as f:  # nosemgrep
			body = f.read()
	except FileNotFoundError:
		raise frappe.DoesNotExistError("Service worker not built")
	response = Response(body, mimetype="application/javascript")
	response.headers["Service-Worker-Allowed"] = SCOPE
	# The browser compares this script byte-for-byte to find updates.
	response.headers["Cache-Control"] = "no-cache"
	return response
