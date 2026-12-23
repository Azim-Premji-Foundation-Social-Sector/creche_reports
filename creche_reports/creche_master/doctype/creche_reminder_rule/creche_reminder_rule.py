# Copyright (c) 2026, TFSS and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import validate_email_address


class CrecheReminderRule(Document):
	def validate(self):
		self.rule_name = (self.rule_name or "").strip()
		if self.timing == "On due date":
			self.days = 0
		if self.timing == "Before due date":
			self.repeat_every_days = 0
		if (self.days or 0) > 60:
			frappe.throw(_("Days must be 60 or fewer."))
		self.min_months_pending = max(self.min_months_pending or 1, 1)
		for field in ("to_emails", "cc", "bcc"):
			self.set(field, ", ".join(_split_emails(self.get(field))))
		self.partners = ", ".join(_split_list(self.partners))
		self.states = ", ".join(_split_list(self.states))
		if not self.send_to_partner and not self.to_emails:
			frappe.throw(_("Choose who gets this reminder: the partner, or at least one address."))

		from creche_reports.api.reminders import check_template

		check_template(self.subject, _("Subject"))
		check_template(self.message, _("Message"))


def _split_emails(value):
	emails = [e.strip() for e in (value or "").replace(";", ",").replace("\n", ",").split(",") if e.strip()]
	for e in emails:
		if not validate_email_address(e):
			frappe.throw(_("{0} is not a valid email address.").format(frappe.bold(e)))
	return emails


def _split_list(value):
	return list(dict.fromkeys(v.strip() for v in (value or "").replace("\n", ",").split(",") if v.strip()))
