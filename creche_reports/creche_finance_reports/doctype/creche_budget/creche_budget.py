# Copyright (c) 2026, TFSS and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document
from frappe.utils import flt


class CrecheBudget(Document):
	# begin: auto-generated types
	# This code is auto-generated. Do not modify anything in this block.

	from typing import TYPE_CHECKING

	if TYPE_CHECKING:
		from frappe.types import DF

		from creche_reports.creche_child.doctype.budget_items.budget_items import BudgetItems

		block: DF.Link | None
		budget_items_list: DF.Table[BudgetItems]
		budget_reference_name: DF.Data
		budget_status: DF.Literal["Active", "Closed"]
		date_of_approval: DF.Date
		district: DF.Link | None
		end_date: DF.Date
		financial_year: DF.Link
		grant_id: DF.Data
		no_of_creches: DF.Int
		partner_id: DF.Link
		partner_name: DF.Data | None
		start_date: DF.Date
		state: DF.Link | None
		total_budget: DF.Currency
	# end: auto-generated types

	def validate(self):
		self.set_totals()

	def on_update(self):
		self.sync_disbursements()

	def set_totals(self):
		"""Line totals and Total budget, worked out here because only the Desk
		form's script did it: saves from the app or an import left them stale.
		A line's year amounts win; a line with only a total is split over 3 years
		(as the Desk form does), so date-prorated figures count it too."""
		if not self.budget_items_list:
			return
		for row in self.budget_items_list:
			years = flt(row.year_1) + flt(row.year_2) + flt(row.year_3)
			if years:
				row.total_amount = years
			elif flt(row.total_amount):
				row.year_1 = row.year_2 = row.year_3 = flt(row.total_amount) / 3
		self.total_budget = sum(flt(row.total_amount) for row in self.budget_items_list)

	def sync_disbursements(self):
		"""Disbursements keep a copy of Total budget and the balance left of it."""
		for d in frappe.get_all(
			"Creche Disbursement",
			filters={"budget_reference_id": self.name},
			fields=["name", "total_budget", "total_disbursement"],
		):
			if flt(d.total_budget) != flt(self.total_budget):
				frappe.db.set_value(
					"Creche Disbursement",
					d.name,
					{
						"total_budget": self.total_budget,
						"balence_budget": flt(self.total_budget) - flt(d.total_disbursement),
					},
				)
