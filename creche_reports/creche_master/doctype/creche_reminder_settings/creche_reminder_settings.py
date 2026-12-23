# Copyright (c) 2026, TFSS and contributors
# For license information, please see license.txt

from frappe.model.document import Document


class CrecheReminderSettings(Document):
	def validate(self):
		from creche_reports.creche_master.doctype.creche_reminder_rule.creche_reminder_rule import (
			_split_emails,
		)
		from creche_reports.utils.report_due import clamp_due_day

		self.report_due_day = clamp_due_day(self.report_due_day)
		self.send_hour = min(max(self.send_hour or 0, 0), 23)
		self.default_cc = ", ".join(_split_emails(self.default_cc))
