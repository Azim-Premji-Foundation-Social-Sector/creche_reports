import { formatInr } from "@/composables/useDashboardFormat";

// Aggregation for the Home page (Explore view, modelled on Budget MIS's Home).
// api/home.py returns one financial year as compact rows; everything the page
// lists, filters and drills into is summed here in the browser, so a click
// never waits on the server. Plain functions over plain data - the page owns
// the reactive state and calls these from computeds.

// What the page can list by or filter on. `budget` facets read the budget a
// row belongs to; `month` and `head` read the row itself.
export const FACETS = {
	month: { label: "Month", plural: "Months" },
	partner: { label: "Partner", plural: "Partners" },
	budget: { label: "Budget reference", plural: "Budget references" },
	grant: { label: "Grant ID", plural: "Grant IDs" },
	state: { label: "State", plural: "States" },
	district: { label: "District", plural: "Districts" },
	block: { label: "Block", plural: "Blocks" },
	head: { label: "Expense head", plural: "Expense heads" },
	status: { label: "Budget status", plural: "Budget status" },
};

// Cards across the top, in order (after the Start/End date fields).
// Expense heads stay a breakdown (record popups, line items) but not a card.
export const LEVELS = ["status", "partner", "budget", "grant", "state", "district", "block"];
// Every facet a record can be broken down by, in "next level" order.
export const BREAKDOWNS = [
	"budget",
	"grant",
	"block",
	"month",
	"head",
	"district",
	"state",
	"partner",
	"status",
];

// Amounts with a real minus sign in front of the rupee ("−₹8", not "₹-8").
export function money(v) {
	return v < 0 ? `−${formatInr(-v)}` : formatInr(v);
}

// `m` indexes the API's `months` (calendar months of the chosen date range).
export function monthLabel(data, m) {
	return data?.months?.[m]?.label ?? "";
}

// "Apr 2026 – Mar 2027" for a span of month indexes (one label if one month).
export function rangeLabel(data, from, thru) {
	const a = monthLabel(data, from);
	const b = monthLabel(data, thru);
	return from === thru ? a : `${a} – ${b}`;
}

// Turns the API payload into one record per (budget, month, head) cell with
// the budget's facets copied on, which is what every filter/group reads.
export function buildRecords(data) {
	if (!data?.budgets) return [];
	return data.rows.map(([b, m, head, ap, di, ut]) => {
		const bud = data.budgets[b];
		return {
			b,
			m,
			head: head || "",
			ap,
			di,
			ut,
			partner: bud.partner,
			budget: bud.ref,
			grant: bud.grant || "",
			state: bud.state,
			district: bud.district,
			block: bud.block,
			status: bud.status || "No status",
			month: m,
		};
	});
}

export function facetValue(rec, k) {
	return k === "month" ? rec.m : rec[k];
}

// The value a facet shows for a budget (used for reports, which carry no head).
function budgetFacet(bud, k) {
	return {
		partner: bud.partner,
		budget: bud.ref,
		grant: bud.grant || "",
		state: bud.state,
		district: bud.district,
		block: bud.block,
		status: bud.status || "No status",
	}[k];
}

export function matches(rec, sel, skip) {
	for (const k in sel) {
		if (k === skip || !sel[k].size) continue;
		const v = facetValue(rec, k);
		// Disbursements carry no expense head, so a head filter keeps them out.
		if (!sel[k].has(v)) return false;
	}
	return true;
}

export function inPeriod(m, period) {
	return m >= period.from && m <= period.thru;
}

// Whether a budget passes the budget-level selections (partner ... block).
export function budgetMatches(bud, sel, extra) {
	for (const k of ["partner", "budget", "grant", "state", "district", "block", "status"]) {
		const s = sel[k];
		if (s?.size && !s.has(budgetFacet(bud, k))) return false;
	}
	if (extra) {
		for (const [k, v] of Object.entries(extra)) {
			if (k === "month" || k === "head") continue;
			if (budgetFacet(bud, k) !== v) return false;
		}
	}
	return true;
}

// Sums for a set of records plus the report-based figures for the budgets
// they cover. `ctx` = { data, period, today, budgetIdx, months }.
export function summarise(recs, ctx) {
	let ap = 0;
	let di = 0;
	let ut = 0;
	for (const r of recs) {
		ap += r.ap;
		di += r.di;
		ut += r.ut;
	}
	const budgets = ctx.budgetIdx ?? new Set(recs.map((r) => r.b));
	const months = ctx.months;
	const { reported, latest } = reportsFor(ctx.data, budgets, ctx.period, months);
	const expectedList = (ctx.data?.expected || []).filter(
		([b, m]) => budgets.has(b) && inPeriod(m, ctx.period) && (!months || months.has(m))
	);
	const due = ctx.data?.due || [];
	// Only months whose due date (Settings' due day of the next month) has passed count
	// towards "reports in / expected" and "late".
	let late = 0;
	let expectedDue = 0;
	let reportsIn = 0;
	for (const [b, m] of expectedList) {
		if (due[m] && due[m] < ctx.today) {
			expectedDue += 1;
			if (reported.has(`${b}:${m}`)) reportsIn += 1;
			else late += 1;
		}
	}
	// Partners whose utilisation is 85%+ of what was disbursed to them (the old
	// dashboard's "Partners with 85%+ Disbursement Utilization" card).
	const byPartner = partnerFlows(recs);
	let partnersDisbursed = 0;
	let partners85 = 0;
	for (const f of byPartner.values())
		if (f.di > 0) {
			partnersDisbursed += 1;
			if (f.ut / f.di >= P85) partners85 += 1;
		}
	let bank = null;
	if (latest.size) {
		bank = 0;
		for (const v of latest.values()) bank += v;
	}
	return {
		ap,
		di,
		ut,
		expectedBank: di - ut,
		bank,
		gap: bank == null ? null : bank - (di - ut),
		// Expected − reported (the "Bank balance gap" tile): + = less in the bank than expected.
		bankGap: bank == null ? null : di - ut - bank,
		partners85,
		partnersDisbursed,
		creches: sumCreches(ctx.data, budgets),
		budgets: budgets.size,
		...activeBudgetTotal(ctx.data, budgets, ctx.statuses),
		reportsIn,
		reportsExpected: expectedDue,
		late,
	};
}

export const P85 = 0.85;
// Disbursed and utilised per partner: Map(partner -> { di, ut }).
export function partnerFlows(recs) {
	const out = new Map();
	for (const r of recs) {
		if (!out.has(r.partner)) out.set(r.partner, { di: 0, ut: 0 });
		const f = out.get(r.partner);
		f.di += r.di;
		f.ut += r.ut;
	}
	return out;
}

// The full sanctioned amount (not prorated to the dates) of these budgets - the
// "Total budget" tile. With no Budget status chosen it is the active (not
// Closed) ones; once statuses are chosen it follows that choice, so picking
// Closed adds the closed budgets (it ignored the filter before).
function activeBudgetTotal(data, budgets, statuses) {
	const chosen = statuses?.size ? statuses : null;
	let total = 0;
	let n = 0;
	for (const b of budgets) {
		const bud = data?.budgets?.[b];
		if (!bud) continue;
		const status = bud.status || "No status";
		if (chosen ? !chosen.has(status) : status === "Closed") continue;
		total += bud.total || 0;
		n += 1;
	}
	return { totalBudget: total, activeBudgets: n, totalWord: chosen ? "" : "active " };
}

function sumCreches(data, budgets) {
	let n = 0;
	for (const b of budgets) n += data?.budgets?.[b]?.creches || 0;
	return n;
}

// Reports in the period for these budgets, and each budget's latest
// reported bank + cash balance within it.
function reportsFor(data, budgets, period, months) {
	const reported = new Set();
	const latest = new Map();
	const latestMonth = new Map();
	for (const [b, m, balance] of data?.reports || []) {
		if (!budgets.has(b) || !inPeriod(m, period) || (months && !months.has(m))) continue;
		reported.add(`${b}:${m}`);
		if (!latestMonth.has(b) || m > latestMonth.get(b)) {
			latestMonth.set(b, m);
			latest.set(b, balance);
		}
	}
	return { reported, latest };
}

// Rows of a breakdown table: one per value of facet `k` among `recs`.
export function groupRows(recs, k, ctx) {
	const groups = new Map();
	for (const r of recs) {
		const v = facetValue(r, k);
		// Disbursements carry no expense head: they are not a head of their own.
		if (k === "head" && !v) continue;
		if (!groups.has(v)) groups.set(v, []);
		groups.get(v).push(r);
	}
	const rows = [];
	for (const [v, rs] of groups) {
		const budgetIdx = new Set(rs.map((r) => r.b));
		// Report figures follow the group: a month row only counts that
		// month's reports; a head row has none (reports carry no head).
		const sub =
			k === "head"
				? { ...summarise(rs, { ...ctx, budgetIdx: new Set() }), bank: null, gap: null }
				: summarise(rs, {
						...ctx,
						budgetIdx,
						months: k === "month" ? new Set([v]) : ctx.months,
				  });
		if (k === "head") sub.creches = 0;
		rows.push({
			v,
			label: k === "month" ? monthLabel(ctx.data, v) : v || "—",
			...sub,
			sub: subLabel(rs, k, ctx),
		});
	}
	return rows;
}

// Per-state (or, with k = "district", per-district) summary for the map
// (shading + hover card): groupRows' figures plus how many partners work there.
export function stateDetails(recs, ctx, k = "state") {
	const partners = {};
	for (const r of recs) if (r[k]) (partners[r[k]] ||= new Set()).add(r.partner);
	const out = {};
	for (const r of groupRows(recs, k, ctx))
		if (r.v) out[r.v] = { ...r, partners: partners[r.v]?.size || 0 };
	return out;
}

function subLabel(rs, k, ctx) {
	const buds = [...new Set(rs.map((r) => r.b))].map((b) => ctx.data.budgets[b]);
	const one = (f) => {
		const s = [...new Set(buds.map((x) => x[f]).filter(Boolean))];
		return s.length === 1
			? s[0]
			: s.length
			? `${s.length} ${FACETS[f].plural.toLowerCase()}`
			: "";
	};
	const creches = buds.reduce((n, x) => n + (x.creches || 0), 0);
	const parts = {
		partner: [one("state"), one("district"), creches ? `${creches} creches` : ""],
		budget: [one("partner"), one("block"), creches ? `${creches} creches` : ""],
		state: [
			`${new Set(buds.map((x) => x.partner)).size} partners`,
			creches ? `${creches} creches` : "",
		],
		district: [one("state"), creches ? `${creches} creches` : ""],
		block: [one("district"), one("partner"), creches ? `${creches} creches` : ""],
		status: [`${buds.length} budgets`, creches ? `${creches} creches` : ""],
	}[k];
	return (parts || []).filter(Boolean).join(" · ");
}

export function sortRows(rows, how, k) {
	const by = {
		largest: (a, b) => b.ap - a.ap || b.ut - a.ut,
		most: (a, b) => pctOf(b.ut, b.di) - pctOf(a.ut, a.di),
		least: (a, b) => pctOf(a.ut, a.di) - pctOf(b.ut, b.di),
		gap: (a, b) => Math.abs(b.gap || 0) - Math.abs(a.gap || 0),
		az: (a, b) => String(a.label).localeCompare(String(b.label)),
	};
	if (k === "month") return [...rows].sort((a, b) => a.v - b.v);
	return [...rows].sort(by[how] || by.largest);
}

export function pctOf(part, whole) {
	return whole ? (part / whole) * 100 : part ? Infinity : 0;
}

export function pctLabel(part, whole) {
	if (!whole) return part ? "—" : "0%";
	return `${Math.round((part / whole) * 100)}%`;
}

// The facet a card's options are grouped under in its dropdown.
export const FACET_PARENT = {
	district: "state",
	block: "district",
	budget: "partner",
	grant: "partner",
};

// Budget MIS's filter-panel options: EVERY value of a facet in `all` (the
// records in the date range), each with the approved amount and number of
// budgets it has once every OTHER card's filter is applied. `has` is false
// for a value those filters leave empty (the card greys it out).
export function facetChoices(all, sel, k) {
	const parentKey = FACET_PARENT[k];
	const seen = new Map();
	for (const r of all) {
		const v = facetValue(r, k);
		if (v === "" || v == null) continue;
		let o = seen.get(v);
		if (!o) seen.set(v, (o = { v, ap: 0, ut: 0, budgets: new Set(), parents: new Set() }));
		if (parentKey) o.parents.add(r[parentKey] || "");
		if (matches(r, sel, k)) {
			o.ap += r.ap || 0;
			o.ut += r.ut || 0;
			o.budgets.add(r.b);
		}
	}
	return [...seen.values()].map((o) => ({
		v: o.v,
		ap: o.ap,
		ut: o.ut,
		n: o.budgets.size,
		has: o.budgets.size > 0,
		parents: [...o.parents].sort(),
	}));
}

// Filters live in the URL (Budget MIS): ?f_partner=A&f_partner=B&from=...&to=...
// so a filtered view can be shared, survives a reload, and Back undoes a change.
const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]).filter((x) => x !== "");
// Filters a bare URL starts with (user's request: only Active budgets, and
// their partners etc., load by default). The URL leaves a default out; an
// empty `?f_status=` means "every status" (the card cleared by hand).
export const DEFAULT_SEL = { status: ["Active"] };
export function isDefaultSel(sel, k) {
	return sameSet(sel[k] || new Set(), new Set(DEFAULT_SEL[k] || []));
}
export function selFromQuery(q) {
	return Object.fromEntries(
		LEVELS.map((k) => {
			const key = `f_${k}`;
			const vals = key in q || !DEFAULT_SEL[k] ? asList(q[key]) : DEFAULT_SEL[k];
			return [k, new Set(vals.map(String))];
		})
	);
}
export function queryWithSel(sel, base = {}) {
	const q = {};
	for (const [k, v] of Object.entries(base)) if (!k.startsWith("f_")) q[k] = v;
	for (const k of LEVELS) {
		if (DEFAULT_SEL[k] && isDefaultSel(sel, k)) continue;
		if (sel[k]?.size) q[`f_${k}`] = [...sel[k]].map(String);
		else if (DEFAULT_SEL[k]) q[`f_${k}`] = "";
	}
	return q;
}
export function sameSet(a, b) {
	if (a.size !== b.size) return false;
	for (const v of a) if (!b.has(v)) return false;
	return true;
}

// The figure-strip tiles for a summary. `words` swaps "Disbursed" for
// "Received" on a partner's own view. `fmt` formats an amount.
export function figureTiles(s, fmt, { partner = false, headFiltered = false, more = false } = {}) {
	const disb = partner ? "Received" : "Disbursed";
	const utOverDi = s.di ? s.ut / s.di : 0;
	const tiles = [];
	// Before Approved (user's request): the whole budget of the active budgets in
	// view, while Approved is only the part that falls in the chosen dates.
	if (!headFiltered)
		tiles.push({
			key: "tb",
			label: "Total budget",
			value: fmt(s.totalBudget || 0),
			desc: `${s.activeBudgets || 0} ${s.totalWord ?? "active "}budget${
				s.activeBudgets === 1 ? "" : "s"
			}`,
		});
	tiles.push(
		{
			key: "ap",
			label: "Up to current month",
			value: fmt(s.ap),
			desc: `${s.budgets} budget${s.budgets === 1 ? "" : "s"} · ${s.creches} creches`,
		},
		headFiltered
			? { key: "di", label: disb, value: "—", desc: "Not recorded by expense head" }
			: {
					key: "di",
					label: disb,
					value: fmt(s.di),
					pct: pctLabel(s.di, s.ap),
					desc: "Of approved",
			  },
		{
			key: "ut",
			label: "Utilised",
			value: fmt(s.ut),
			pct: headFiltered ? pctLabel(s.ut, s.ap) : pctLabel(s.ut, s.di),
			pctTone:
				!headFiltered && utOverDi > 1
					? "red"
					: !headFiltered && utOverDi >= 0.85
					? "green"
					: "",
			desc: headFiltered
				? "Of approved"
				: s.ut > s.di
				? `${fmt(s.ut - s.di)} more than ${partner ? "received" : "disbursed"}`
				: `Of ${disb.toLowerCase()}`,
		}
	);
	if (!headFiltered) {
		tiles.push(
			{
				key: "yet",
				label: partner ? "Yet to receive" : "Yet to disburse",
				value: fmt(Math.max(0, s.ap - s.di)),
				desc: "Approved − " + disb.toLowerCase(),
			},
			{
				key: "exp",
				label: "Expected bank",
				value: fmt(s.expectedBank),
				tone: s.expectedBank < 0 ? "red" : "",
				desc: `${disb} − utilised`,
			},
			{
				key: "bank",
				label: "Reported bank",
				value: s.bank == null ? "—" : fmt(s.bank),
				pct:
					s.gap != null && Math.abs(s.gap) >= 1
						? `${s.gap > 0 ? "+" : "−"}${fmt(Math.abs(s.gap))}`
						: "",
				pctTone: "red",
				desc:
					s.bank == null
						? "No report in this period"
						: s.gap != null && Math.abs(s.gap) >= 1
						? "Gap vs expected"
						: "Matches expected",
			}
		);
		// Home's own strip only (user's request): the bank gap on its own tile and the
		// 85%+ partners count (not for a partner, who is only ever one).
		if (more) {
			const g = s.bankGap;
			tiles.push({
				key: "gap",
				label: "Bank balance gap",
				value: g == null ? "—" : fmt(g),
				tone: g != null && Math.abs(g) >= 1 ? "red" : "",
				desc:
					g == null
						? "No report in this period"
						: Math.abs(g) < 1
						? "Matches expected"
						: g > 0
						? "Bank below expected"
						: "Bank above expected",
			});
			if (!partner)
				tiles.push({
					key: "p85",
					// The user's wording in full: the title takes two lines (`wrap`) in
					// place of a description, so the cell stays a tile's height.
					label: "Partners with 85%+ disbursement utilisation",
					wrap: true,
					// Just the count, like the Desk Creche Dashboard's card (user's request).
					value: String(s.partners85 || 0),
				});
		}
	}
	// No "Reports" tile (removed at the user's request, 2026-12-22).
	return tiles;
}

// Overdue reports for the given budgets: [{ m, due, budgets: [..] }], oldest first.
export function lateReports(data, budgets, period) {
	const reported = new Set((data?.reports || []).map(([b, m]) => `${b}:${m}`));
	const byMonth = new Map();
	for (const [b, m] of data?.expected || []) {
		if (!budgets.has(b) || (period && !inPeriod(m, period))) continue;
		if (!(data.due[m] < data.today) || reported.has(`${b}:${m}`)) continue;
		if (!byMonth.has(m)) byMonth.set(m, []);
		byMonth.get(m).push(b);
	}
	return [...byMonth]
		.sort((a, b) => a[0] - b[0])
		.map(([m, bs]) => ({ m, due: data.due[m], budgets: bs }));
}

// The next report not yet in and not yet late, for a partner's banner.
export function nextDue(data, budgets) {
	const reported = new Set((data?.reports || []).map(([b, m]) => `${b}:${m}`));
	let best = null;
	for (const [b, m] of data?.expected || []) {
		if (!budgets.has(b) || reported.has(`${b}:${m}`)) continue;
		const due = data.due[m];
		if (due >= data.today && data.months[m].start <= data.today) {
			if (!best || due < best.due) best = { m, due };
		}
	}
	return best;
}
