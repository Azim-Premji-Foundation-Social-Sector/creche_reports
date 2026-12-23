"""Data for the Home page (the Explore view, modelled on Budget MIS's Home).

One call returns everything the page needs for a date range (default: from
the earliest budget the user can see to the end of this month) as compact rows, and the browser aggregates them for whatever the user lists, filters
or drills into - no round trip per click, same as Budget MIS's Explore tab.

Scoping is the same as the old dashboard (creche_dashboard.py): every Creche
Budget query adds the permitted-budget-name constraint from
creche_reports.api.permissions, and disbursements/utilisation are read only
for those budgets. A partner user therefore gets only their own rows, and
the same page serves partners and the finance team.

Figures per row, for one budget in one calendar month of the range (an index
into `months`, each clipped to the range) and one expense head:
  approved  - the budget's line items prorated to that month by budget year
              (the same _prorata_by_budget_year the old dashboard uses)
  disbursed - Disbursement Tracker amounts dated in that month (head "")
  utilised  - Utilisation Items of that month's utilisation report
Reports: one per budget per month, carrying the bank + cash balance the
partner reported and the report's name. `disbursements` lists each tracker
row (budget, month, date, amount, Creche Disbursement name) for drill-down. A month's report is due on the 5th of the next month.
"""

import calendar
from datetime import date, timedelta

import frappe
from frappe import _
from frappe.utils import flt, getdate, nowdate

from creche_reports.api import permissions as perm
from creche_reports.api.creche_dashboard import _prorata_by_budget_year
from creche_reports.utils.report_due import get_report_due_day

FY_MONTHS = [
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
	"January",
	"February",
	"March",
]
NO_HEAD = "Unclassified"


def _fy_start_year(fy: str) -> int:
	return int(str(fy).split("-")[0])


def _month_bounds(fy: str, idx: int) -> tuple[date, date]:
	"""First and last day of FY month `idx` (0 = April)."""
	start_year = _fy_start_year(fy)
	month = (idx + 3) % 12 + 1
	year = start_year if month >= 4 else start_year + 1
	return date(year, month, 1), date(year, month, calendar.monthrange(year, month)[1])


def _current_fy(today: date) -> str:
	y = today.year if today.month >= 4 else today.year - 1
	return f"{y}-{str(y + 1)[2:]}"


MAX_MONTHS = 120
SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def _earliest_start(end: date) -> date:
	"""Default start when none is chosen: the first month of the earliest budget
	the user can see that starts by `end`, at most MAX_MONTHS back (the current
	financial year's 1 April if there is none)."""
	floor = date(end.year - MAX_MONTHS // 12, end.month, 1) + timedelta(days=32)
	floor = floor.replace(day=1)
	filters = perm.apply_budget_id_scope({"start_date": ["<=", end]}, column="name")
	first = None
	if filters.get("name") != ["in", ["__none__"]]:
		first = frappe.get_all(
			"Creche Budget",
			filters=filters,
			pluck="start_date",
			order_by="start_date asc",
			limit=1,
			ignore_permissions=True,
		)
	if not first or not first[0]:
		return min(_month_bounds(_current_fy(getdate(nowdate())), 0)[0], end)
	return max(getdate(first[0]).replace(day=1), floor)


def _range(start_date, end_date) -> tuple[date, date]:
	"""The requested range. End defaults to the end of this month; with no
	start, the range starts at the earliest budget the user can see."""
	today = getdate(nowdate())
	end = (
		getdate(end_date)
		if end_date
		else date(today.year, today.month, calendar.monthrange(today.year, today.month)[1])
	)
	start = getdate(start_date) if start_date else _earliest_start(end)
	if end < start:
		start, end = end, start
	if _count_months(start, end) > MAX_MONTHS:
		frappe.throw(_("Choose a range of {0} years or less.").format(MAX_MONTHS // 12))
	return start, end


def _months_in(start: date, end: date) -> list[dict]:
	"""Calendar months touching [start, end], each clipped to the range, with
	the financial year / FY month name a utilisation report files it under,
	and the date that report is due (Creche Reminder Settings > Report Due On)."""
	due_day = get_report_due_day()
	out = []
	y, m = start.year, start.month
	while date(y, m, 1) <= end:
		first = date(y, m, 1)
		last = date(y, m, calendar.monthrange(y, m)[1])
		nxt = last + timedelta(days=1)
		out.append(
			{
				"key": f"{y}-{m:02d}",
				"label": f"{SHORT[m - 1]} {y}",
				"short": SHORT[m - 1],
				"start": str(max(first, start)),
				"end": str(min(last, end)),
				"fy": _current_fy(first),
				"fy_month": FY_MONTHS[(m - 4) % 12],
				"due": str(date(nxt.year, nxt.month, due_day)),
			}
		)
		y, m = (y + 1, 1) if m == 12 else (y, m + 1)
	return out


@frappe.whitelist()
def get_home_data(start_date: str | None = None, end_date: str | None = None) -> dict:
	today = getdate(nowdate())
	start, end = _range(start_date, end_date)
	months = _months_in(start, end)

	roles = set(frappe.get_roles())
	base = {
		"start_date": str(start),
		"end_date": str(end),
		"months": months,
		"today": str(today),
		"due_day": get_report_due_day(),
		"is_partner": "Creche Partner" in roles and not perm.is_unrestricted_user(),
		"budgets": [],
		"rows": [],
		"reports": [],
		"expected": [],
		"disbursements": [],
		# Every Budget Status choice, so the filter offers Closed even when no
		# budget in view is closed yet.
		"statuses": [
			o for o in (frappe.get_meta("Creche Budget").get_options("budget_status") or "").split("\n") if o
		],
	}
	# Budgets that run at some point in the range, scoped to the user.
	filters = perm.apply_budget_id_scope(
		{"start_date": ["<=", end], "end_date": [">=", start]}, column="name"
	)
	if filters.get("name") == ["in", ["__none__"]]:
		return base
	budgets = frappe.get_all(
		"Creche Budget",
		filters=filters,
		fields=[
			"name",
			"budget_reference_name",
			"grant_id",
			"partner_id",
			"partner_name",
			"state",
			"district",
			"block",
			"no_of_creches",
			"budget_status",
			"financial_year",
			"start_date",
			"end_date",
			"total_budget",
		],
		order_by="partner_name asc, name asc",
		ignore_permissions=True,
	)
	if not budgets:
		return base

	ids = [b.name for b in budgets]
	index = {b.name: i for i, b in enumerate(budgets)}
	segments = [(getdate(x["start"]), getdate(x["end"])) for x in months]
	month_of = {x["key"]: i for i, x in enumerate(months)}
	# A utilisation report is filed under (financial year, month name).
	report_month = {(x["fy"], x["fy_month"]): i for i, x in enumerate(months)}
	fys = sorted({x["fy"] for x in months})
	cells: dict[tuple[int, int, str], list[float]] = {}

	def add(b: int, m: int, head: str, slot: int, amount: float) -> None:
		cells.setdefault((b, m, head), [0.0, 0.0, 0.0])[slot] += amount

	# Approved: line items per main head, prorated to each month of the range.
	items = frappe.db.sql(
		"""SELECT parent, COALESCE(NULLIF(budget_main_head, ''), %(none)s) AS head,
		          SUM(COALESCE(year_1, 0)) AS y1, SUM(COALESCE(year_2, 0)) AS y2,
		          SUM(COALESCE(year_3, 0)) AS y3
		   FROM `tabBudget Items`
		   WHERE parenttype = 'Creche Budget' AND parent IN %(ids)s
		   GROUP BY parent, head""",
		{"ids": ids, "none": NO_HEAD},
		as_dict=True,
	)
	with_items = set()
	# Full budget per budget = sum of its line items (as the Desk dashboard
	# does), not the stored total_budget field, which can be stale.
	item_total: dict[str, float] = {}
	for it in items:
		b = budgets[index[it.parent]]
		with_items.add(it.parent)
		item_total[it.parent] = item_total.get(it.parent, 0.0) + flt(it.y1) + flt(it.y2) + flt(it.y3)
		for m, seg in enumerate(segments):
			amount = _prorata_by_budget_year(it.y1, it.y2, it.y3, b.start_date, b.end_date, [seg])["total"]
			if amount:
				add(index[it.parent], m, it.head, 0, amount)
	# A budget with no line items: spread its stored total evenly over its months.
	for b in budgets:
		if b.name in with_items or not flt(b.total_budget):
			continue
		months = [
			m for m, (s, e) in enumerate(segments) if getdate(b.start_date) <= e and getdate(b.end_date) >= s
		]
		span = _count_months(getdate(b.start_date), getdate(b.end_date))
		for m in months:
			add(index[b.name], m, NO_HEAD, 0, flt(b.total_budget) / span)

	# Disbursed: tracker rows dated in the range. Each entry is also listed so the
	# Disbursed figure can be drilled into its releases.
	disbursements = []
	for d in frappe.db.sql(
		"""SELECT cd.name, cd.budget_reference_id AS budget, dt.date_of_disbursement AS on_date,
		          dt.disbursed_amount AS amount
		   FROM `tabCreche Disbursement` cd
		   INNER JOIN `tabDisbursement Tracker` dt
		     ON dt.parent = cd.name AND dt.parenttype = 'Creche Disbursement'
		   WHERE cd.budget_reference_id IN %(ids)s
		     AND dt.date_of_disbursement BETWEEN %(s)s AND %(e)s
		   ORDER BY dt.date_of_disbursement ASC""",
		{"ids": ids, "s": start, "e": end},
		as_dict=True,
	):
		on = getdate(d.on_date)
		m = month_of[f"{on.year}-{on.month:02d}"]
		add(index[d.budget], m, "", 1, flt(d.amount))
		disbursements.append([index[d.budget], m, str(on), round(flt(d.amount), 2), d.name])

	# Utilised: items of the monthly reports for months in the range, by main head.
	for u in frappe.db.sql(
		"""SELECT cu.budget_reference_id AS budget, cu.financial_year AS fy, cu.month,
		          COALESCE(NULLIF(ui.budget_main_head, ''), %(none)s) AS head,
		          SUM(ui.total_amount) AS amount
		   FROM `tabCreche utilisation` cu
		   INNER JOIN `tabUtilisation Items` ui
		     ON ui.parent = cu.name AND ui.parenttype = 'Creche utilisation'
		   WHERE cu.budget_reference_id IN %(ids)s AND cu.financial_year IN %(fys)s
		   GROUP BY cu.budget_reference_id, cu.financial_year, cu.month, head""",
		{"ids": ids, "fys": fys, "none": NO_HEAD},
		as_dict=True,
	):
		m = report_month.get((u.fy, u.month))
		if m is not None:
			add(index[u.budget], m, u.head, 2, flt(u.amount))

	# Reports: one per budget per month, with the reported bank + cash balance.
	reports = []
	reported = set()
	for r in frappe.db.sql(
		"""SELECT name, budget_reference_id AS budget, financial_year AS fy, month,
		          balance_amount, creation
		   FROM `tabCreche utilisation`
		   WHERE budget_reference_id IN %(ids)s AND financial_year IN %(fys)s
		   ORDER BY creation ASC""",
		{"ids": ids, "fys": fys},
		as_dict=True,
	):
		m = report_month.get((r.fy, r.month))
		if m is None:
			continue
		key = (index[r.budget], m)
		if key in reported:  # keep the latest report for a month
			reports = [x for x in reports if (x[0], x[1]) != key]
		reported.add(key)
		reports.append([key[0], key[1], flt(r.balance_amount), str(getdate(r.creation)), r.name])

	# Months a report is expected for: the budget runs in that month and is active.
	expected = [
		[i, m]
		for i, b in enumerate(budgets)
		if b.budget_status != "Closed"
		for m, (s, e) in enumerate(segments)
		if getdate(b.start_date) <= e and getdate(b.end_date) >= s
	]

	base["budgets"] = [
		{
			"id": b.name,
			"ref": b.budget_reference_name or b.name,
			"grant": b.grant_id or "",
			"partner_id": b.partner_id,
			"partner": b.partner_name or b.partner_id or "",
			"state": b.state or "",
			"district": b.district or "",
			"block": b.block or "",
			"creches": int(b.no_of_creches or 0),
			"status": b.budget_status or "",
			# For the Operational overview popup (budget list, its export).
			"fy": b.financial_year or "",
			"start": str(b.start_date or ""),
			"end": str(b.end_date or ""),
			"total": round(item_total.get(b.name, flt(b.total_budget)), 2),
		}
		for b in budgets
	]
	base["rows"] = [
		[b, m, head, round(v[0], 2), round(v[1], 2), round(v[2], 2)] for (b, m, head), v in cells.items()
	]
	base["reports"] = reports
	base["expected"] = expected
	base["disbursements"] = disbursements
	base["due"] = [x["due"] for x in months]
	return base


def _count_months(start: date, end: date) -> int:
	return max(1, (end.year - start.year) * 12 + end.month - start.month + 1)


@frappe.whitelist()
def get_line_items(
	budgets: list[str] | str,
	start_date: str | None = None,
	end_date: str | None = None,
	months: list[int] | str | None = None,
	heads: list[str] | str | None = None,
) -> dict:
	"""Leaf level of a Home drill-down: approved vs utilised per budget line
	item (main head > sub head > type of expenses) for the given budgets and
	months (indexes into get_home_data's `months` for the same range),
	summed across the budgets.

	Approved is each Budget Items row prorated to those months; utilised is
	the Utilisation Items of those months' reports. Lines match on
	`type_of_expenses_id` (falling back to the line's name). The requested
	budgets are narrowed by the same permission scope as get_home_data, so a
	partner can never read another partner's lines by passing its name.

	Each item also carries `ap`/`ut`: its approved/utilised per month, aligned
	with the returned `months` labels (the requested months, in order).
	"""
	budgets = frappe.parse_json(budgets) if isinstance(budgets, str) else budgets
	months = frappe.parse_json(months) if isinstance(months, str) else months
	heads = frappe.parse_json(heads) if isinstance(heads, str) else heads
	if not isinstance(budgets, list) or not budgets:
		return {"items": [], "months": []}
	in_range = _months_in(*_range(start_date, end_date))
	months = sorted({int(m) for m in (months or range(len(in_range))) if 0 <= int(m) < len(in_range)})
	chosen = [in_range[m] for m in months]
	heads = set(heads or [])

	filters = perm.apply_budget_id_scope({"name": ["in", [str(b) for b in budgets]]}, column="name")
	labels = [x["label"] for x in chosen]
	if filters.get("name") == ["in", ["__none__"]]:
		return {"items": [], "months": labels}
	rows = frappe.get_all(
		"Creche Budget", filters=filters, fields=["name", "start_date", "end_date"], ignore_permissions=True
	)
	if not rows:
		return {"items": [], "months": labels}
	ids = [b.name for b in rows]
	segments = [(getdate(x["start"]), getdate(x["end"])) for x in chosen]
	lines: dict[str, dict] = {}

	def line(key: str, main: str, sub: str, item: str) -> dict:
		return lines.setdefault(
			key,
			{
				"main": main or NO_HEAD,
				"sub": sub or NO_HEAD,
				"item": item or "Unnamed line",
				"ap": [0.0] * len(chosen),
				"ut": [0.0] * len(chosen),
			},
		)

	# Per budget, the share of each budget year (Y1..Y3) falling in each chosen
	# month - the same proration as the period total, one month at a time.
	shares: dict[str, list[tuple[float, float, float]]] = {}
	for b in rows:
		out = []
		for seg in segments:
			# 12 a year gives whole month counts back (it rounds to 2 places).
			p = _prorata_by_budget_year(12, 12, 12, b.start_date, b.end_date, [seg])
			out.append((p["year_1"] / 12, p["year_2"] / 12, p["year_3"] / 12))
		shares[b.name] = out
	for it in frappe.db.sql(
		"""SELECT parent, type_of_expenses_id AS id, type_of_expenses AS item,
		          budget_main_head AS main, budget_sub_head AS sub,
		          COALESCE(year_1, 0) AS y1, COALESCE(year_2, 0) AS y2, COALESCE(year_3, 0) AS y3
		   FROM `tabBudget Items`
		   WHERE parenttype = 'Creche Budget' AND parent IN %(ids)s""",
		{"ids": ids},
		as_dict=True,
	):
		if heads and (it.main or NO_HEAD) not in heads:
			continue
		ap = line(it.id or it.item or "", it.main, it.sub, it.item)["ap"]
		y1, y2, y3 = flt(it.y1), flt(it.y2), flt(it.y3)
		for i, (f1, f2, f3) in enumerate(shares[it.parent]):
			ap[i] += y1 * f1 + y2 * f2 + y3 * f3

	keys = {(x["fy"], x["fy_month"]): i for i, x in enumerate(chosen)}
	for u in frappe.db.sql(
		"""SELECT cu.financial_year AS fy, cu.month, ui.type_of_expenses_id AS id,
		          ui.type_of_expenses AS item, ui.budget_main_head AS main, ui.budget_sub_head AS sub,
		          SUM(ui.total_amount) AS amount
		   FROM `tabCreche utilisation` cu
		   INNER JOIN `tabUtilisation Items` ui
		     ON ui.parent = cu.name AND ui.parenttype = 'Creche utilisation'
		   WHERE cu.budget_reference_id IN %(ids)s AND cu.financial_year IN %(fys)s
		   GROUP BY cu.financial_year, cu.month, ui.type_of_expenses_id, ui.type_of_expenses,
		            ui.budget_main_head, ui.budget_sub_head""",
		{"ids": ids, "fys": sorted({k[0] for k in keys}) or [""]},
		as_dict=True,
	):
		if (u.fy, u.month) not in keys:
			continue
		if heads and (u.main or NO_HEAD) not in heads:
			continue
		line(u.id or u.item or "", u.main, u.sub, u.item)["ut"][keys[(u.fy, u.month)]] += flt(u.amount)

	items = []
	for v in lines.values():
		ap = [round(x, 2) for x in v["ap"]]
		ut = [round(x, 2) for x in v["ut"]]
		approved, utilised = round(sum(v["ap"]), 2), round(sum(v["ut"]), 2)
		if approved or utilised:
			items.append({**v, "ap": ap, "ut": ut, "approved": approved, "utilised": utilised})
	items.sort(key=lambda x: (x["main"], x["sub"], x["item"]))
	return {"items": items, "months": labels}
