<template>
	<!-- A side panel: a rail to the right of the form from xl (DoctypeForm
	places it), a card above the form below that. One collapsible group per
	linked doctype. -->
	<aside
		v-if="connections.length"
		class="rounded-lg border border-outline-gray-2 bg-surface-white xl:rounded-none xl:border-0 xl:border-l xl:bg-transparent xl:pl-4"
		aria-label="Connections"
	>
		<div class="flex h-10 items-center gap-2 pl-3 pr-1.5 xl:h-8 xl:pl-2 xl:pr-0">
			<h3 class="type-label flex-1 text-ink-gray-6">
				Connections
				<span
					v-if="totalLinked != null"
					class="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-surface-gray-2 px-1 align-[1px] text-[11px] font-medium normal-case tracking-normal tabular-nums text-ink-gray-6"
					>{{ totalLinked }}</span
				>
			</h3>
			<Button
				variant="ghost"
				size="sm"
				:tooltip="allOpen ? 'Collapse all' : 'Expand all'"
				:label="allOpen ? 'Collapse all connections' : 'Expand all connections'"
				class="max-sm:size-10"
				@click="setAll(!allOpen)"
			>
				<LucideIcon
					:name="allOpen ? 'chevrons-down-up' : 'chevrons-up-down'"
					class="size-3.5"
				/>
			</Button>
		</div>

		<div class="divide-y divide-outline-gray-1 border-t border-outline-gray-1 xl:mt-1">
			<section v-for="conn in connections" :key="conn.key">
				<!-- Group header: the expand/collapse toggle. -->
				<button
					type="button"
					class="group flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-surface-gray-1 focus-visible:bg-surface-gray-1 focus-visible:outline-none max-sm:min-h-11 xl:rounded-md xl:px-2"
					:aria-expanded="isOpen(conn)"
					:aria-controls="`conn-${conn.slot}`"
					@click="toggle(conn)"
				>
					<LucideIcon
						name="chevron-right"
						class="size-3.5 flex-shrink-0 text-ink-gray-4 motion-safe:transition-transform motion-safe:duration-200"
						:class="{ 'rotate-90': isOpen(conn) }"
						aria-hidden="true"
					/>
					<LucideIcon
						:name="conn.icon"
						class="size-4 flex-shrink-0 text-ink-gray-5"
						aria-hidden="true"
					/>
					<span class="min-w-0 flex-1 truncate text-sm font-medium text-ink-gray-8">
						{{ conn.label }}
					</span>
					<span
						v-if="conn.amount && rowsOf(conn).length"
						class="flex-shrink-0 text-xs tabular-nums text-ink-gray-5"
						>{{ formatInr(totalOf(conn)) }}</span
					>
					<span
						class="inline-flex h-4 min-w-4 flex-shrink-0 items-center justify-center rounded-full px-1 text-[11px] font-medium tabular-nums"
						:class="
							countOf(conn)
								? 'bg-surface-gray-3 text-ink-gray-7'
								: 'bg-surface-gray-2 text-ink-gray-4'
						"
						>{{ conn.rowsResource.data ? countOf(conn) : "–" }}</span
					>
				</button>

				<!-- Group body; height animates 0fr -> 1fr. -->
				<div
					:id="`conn-${conn.slot}`"
					class="grid motion-safe:transition-[grid-template-rows] motion-safe:duration-200 motion-safe:ease-out"
					:class="isOpen(conn) ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'"
					:inert="!isOpen(conn) || undefined"
				>
					<div class="min-h-0 overflow-hidden">
						<div class="pb-2 pl-8 pr-2 xl:pl-6 xl:pr-0">
							<SkeletonList
								v-if="conn.rowsResource.loading && !conn.rowsResource.data"
								:rows="2"
								height="2rem"
							/>
							<p
								v-else-if="!rowsOf(conn).length"
								class="py-1 text-xs text-ink-gray-5"
							>
								No {{ conn.plural }} yet
							</p>
							<ul v-else class="space-y-px">
								<li v-for="row in visibleRows(conn)" :key="row.name">
									<button
										type="button"
										class="group/row grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-md px-2 py-1 text-left transition-colors hover:bg-surface-gray-2 focus-visible:bg-surface-gray-2 focus-visible:outline-none disabled:cursor-default max-sm:min-h-11"
										:disabled="!conn.route"
										@click="openRecord(conn, row.name)"
									>
										<span class="min-w-0">
											<span class="block truncate text-sm text-ink-gray-8">{{
												row.name
											}}</span>
											<span
												v-if="subline(conn, row)"
												class="block truncate text-xs text-ink-gray-5"
												>{{ subline(conn, row) }}</span
											>
										</span>
										<span
											v-if="conn.amount"
											class="text-sm tabular-nums text-ink-gray-7"
											:title="conn.amount.label"
											>{{ formatInrFull(row[conn.amount.fieldname]) }}</span
										>
									</button>
								</li>
							</ul>
							<div class="mt-1 flex flex-wrap items-center gap-x-1">
								<Button
									v-if="hiddenCount(conn) > 0"
									variant="ghost"
									size="sm"
									@click="showAll[conn.key] = true"
								>
									Show {{ hiddenCount(conn) }} more
								</Button>
								<Button
									v-if="conn.canCreate"
									variant="ghost"
									size="sm"
									:label="`New ${conn.singular}`"
									@click="addNew(conn)"
								>
									<template #prefix>
										<LucideIcon name="plus" class="size-3.5" />
									</template>
									New
								</Button>
								<Button
									v-if="conn.route && rowsOf(conn).length"
									variant="ghost"
									size="sm"
									:label="`Open ${conn.label} list`"
									@click="viewAll(conn)"
								>
									Open list
									<template #suffix>
										<LucideIcon name="arrow-up-right" class="size-3.5" />
									</template>
								</Button>
							</div>
						</div>
					</div>
				</div>
			</section>
		</div>
	</aside>
</template>

<script setup>
import { computed, reactive, watch } from "vue";
import { useRouter } from "vue-router";
import { Button, useCall } from "frappe-ui";
import LucideIcon from "@/components/LucideIcon.vue";
import SkeletonList from "@/components/SkeletonList.vue";
import { routeSlugForDoctype } from "@/data/doctypeRoutes";
import { sidebarItemsResource } from "@/data/sidebarItems";
import { formatInr, formatInrFull, formatDate } from "@/composables/useDashboardFormat";

// Frappe desk's own "Connections", driven the same way it is in real Desk:
// a doctype's `links` metadata (DocType Link child rows) names every other
// doctype that links back to it, and the field on that side that holds the
// connection. Nothing here is hardcoded per doctype.
//
// A side panel (DoctypeForm puts it in a sticky rail right of the form from
// xl, above the form below that): one collapsible group per linked doctype -
// sidebar icon, label, short total, count - that slides its records open;
// Expand all / Collapse all on top. Which are open is remembered per doctype
// in localStorage (a convenience only); with nothing remembered, groups that
// have records start open on a wide screen and closed otherwise. Each open
// connection lists one row per record showing what tells them apart (ID,
// period, amount). Which fields those are comes from the
// linked doctype's own meta (see pickFields) - the records' titles are not
// shown, since they are usually this record's own name repeated.
//
// `links` is read once at setup (not in a computed) because each connection
// owns its own useCall resources; `links` comes from the parent's already
// loaded meta and does not change after mount.
const props = defineProps({
	doctype: { type: String, required: true },
	name: { type: String, required: true },
	links: { type: Array, default: () => [] },
});

const ROW_LIMIT = 100; // rows fetched per connection
const PREVIEW = 5; // rows shown before "Show n more"

const router = useRouter();
const showAll = reactive({});

// Open connections, remembered per doctype. Closed by default.
const storageKey = `creche-connections-open:${props.doctype}`;
function loadOpen() {
	try {
		const raw = localStorage.getItem(storageKey);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
}
const stored = loadOpen();
const openKeys = reactive(new Set(stored || []));
// Nothing remembered + wide screen (the rail): open groups that have records.
const autoOpen = !stored && window.matchMedia?.("(min-width: 1280px)").matches;
function saveOpen() {
	try {
		localStorage.setItem(storageKey, JSON.stringify([...openKeys]));
	} catch {
		// private mode / blocked storage: state just isn't remembered
	}
}

// The sidebar's own label and icon for a doctype, so a card reads the same
// as the menu entry that opens its list.
function sidebarEntry(doctype) {
	const walk = (items) => {
		for (const item of items || []) {
			if (item.is_group) {
				const hit = walk(item.children);
				if (hit) return hit;
			} else if (item.doctype === doctype) return item;
		}
		return null;
	};
	return walk(sidebarItemsResource.data);
}

// From the linked doctype's meta: the money figure to show per row and the
// fields that say which period a row is for.
function pickFields(meta) {
	const fields = meta?.fields || [];
	const currencies = fields.filter((f) => f.fieldtype === "Currency" && !f.hidden);
	const amount =
		currencies.find((f) => f.in_list_view && /^total/.test(f.fieldname)) ||
		currencies.find((f) => f.in_list_view) ||
		null;
	const byName = (n) => fields.find((f) => f.fieldname === n);
	const period = [byName("month"), byName("financial_year")].filter(Boolean);
	const date = fields.find((f) => f.fieldtype === "Date" && !f.hidden) || null;
	return { amount, period, date };
}

const connections = props.links
	.filter((l) => !l.hidden)
	.map((l) => {
		const key = `${l.link_doctype}:${l.link_fieldname}`;
		const slug = routeSlugForDoctype(l.link_doctype);
		const filters = () => JSON.stringify({ [l.link_fieldname]: props.name });

		const metaResource = useCall({
			url: `/api/v2/doctype/${l.link_doctype}/meta`,
			method: "GET",
			cacheKey: `creche-reports-meta-${l.link_doctype}`,
		});
		const picked = computed(() => pickFields(metaResource.data));

		const countResource = useCall({
			url: "/api/v2/method/frappe.client.get_count",
			method: "GET",
			params: () => ({ doctype: l.link_doctype, filters: filters() }),
			immediate: false,
		});
		const rowsResource = useCall({
			url: `/api/v2/document/${l.link_doctype}`,
			method: "GET",
			params: () => {
				const p = picked.value;
				const fields = new Set(["name", "creation"]);
				if (p.amount) fields.add(p.amount.fieldname);
				p.period.forEach((f) => fields.add(f.fieldname));
				if (p.date) fields.add(p.date.fieldname);
				return {
					fields: JSON.stringify([...fields]),
					filters: filters(),
					// Newest period first when the doctype has a date, else newest added.
					order_by: p.date ? `${p.date.fieldname} desc, creation desc` : "creation desc",
					limit: ROW_LIMIT,
				};
			},
			immediate: false,
		});

		const entry = computed(() => sidebarEntry(l.link_doctype));
		// "Creche Disbursement" -> "Disbursement": the app name adds nothing here.
		const label = computed(
			() =>
				entry.value?.label ||
				l.link_doctype.replace(/^Creche\s+/i, "").replace(/^./, (c) => c.toUpperCase())
		);
		return reactive({
			key,
			slot: key.replace(/[^a-z0-9]+/gi, "-").toLowerCase(),
			linkDoctype: l.link_doctype,
			linkFieldname: l.link_fieldname,
			label,
			icon: computed(() => entry.value?.icon || "file-text"),
			// "Creche Disbursement" -> "disbursements" for the empty state.
			singular: computed(() => label.value.toLowerCase()),
			plural: computed(() => {
				const s = label.value.toLowerCase();
				return s.endsWith("s") ? s : `${s}s`;
			}),
			amount: computed(() => picked.value.amount),
			period: computed(() => picked.value.period),
			date: computed(() => picked.value.date),
			route: slug,
			canCreate: !!slug,
			metaResource,
			countResource,
			rowsResource,
		});
	});

function isOpen(conn) {
	return openKeys.has(conn.key);
}
let touched = false;
function toggle(conn) {
	touched = true;
	if (openKeys.has(conn.key)) openKeys.delete(conn.key);
	else openKeys.add(conn.key);
	saveOpen();
}
function setAll(open) {
	touched = true;
	for (const conn of connections) {
		if (open) openKeys.add(conn.key);
		else openKeys.delete(conn.key);
	}
	saveOpen();
}
const allOpen = computed(() => connections.every(isOpen));
const totalLinked = computed(() => {
	if (connections.some((c) => !c.rowsResource.data)) return null;
	return connections.reduce((sum, c) => sum + countOf(c), 0);
});

function rowsOf(conn) {
	return conn.rowsResource.data || [];
}
function visibleRows(conn) {
	const rows = rowsOf(conn);
	return showAll[conn.key] ? rows : rows.slice(0, PREVIEW);
}
function hiddenCount(conn) {
	return showAll[conn.key] ? 0 : Math.max(0, rowsOf(conn).length - PREVIEW);
}
function countOf(conn) {
	return conn.countResource.data ?? rowsOf(conn).length;
}
function totalOf(conn) {
	const f = conn.amount?.fieldname;
	return rowsOf(conn).reduce((sum, r) => sum + (parseFloat(r[f]) || 0), 0);
}

// What tells one row from another: its period (month, FY), else its date,
// else when it was added.
function subline(conn, row) {
	const period = conn.period
		.filter((f) => row[f.fieldname])
		.map((f) =>
			f.fieldname === "financial_year" ? `FY ${row[f.fieldname]}` : row[f.fieldname]
		);
	if (period.length) return period.join(" · ");
	if (conn.date && row[conn.date.fieldname]) return formatDate(row[conn.date.fieldname]);
	return row.creation ? `Added ${formatDate(row.creation)}` : "";
}

// Fetch rows once the linked meta is known (it decides which fields to ask
// for), and again whenever the record itself changes.
for (const conn of connections) {
	if (autoOpen)
		watch(
			() => conn.rowsResource.data,
			(rows) => {
				if (!touched && rows?.length) openKeys.add(conn.key);
			}
		);
	watch(
		() => [props.name, !!conn.metaResource.data],
		([, hasMeta]) => {
			conn.countResource.fetch();
			if (hasMeta) conn.rowsResource.fetch();
		},
		{ immediate: true }
	);
}

function openRecord(conn, recordName) {
	if (!conn.route) return;
	router.push({ name: "DoctypeForm", params: { doctypeRoute: conn.route, name: recordName } });
}

function viewAll(conn) {
	if (!conn.route) return;
	router.push({
		name: "DoctypeList",
		params: { doctypeRoute: conn.route },
		query: { filters: JSON.stringify({ [conn.linkFieldname]: props.name }) },
	});
}

function addNew(conn) {
	if (!conn.route) return;
	router.push({
		name: "DoctypeNew",
		params: { doctypeRoute: conn.route },
		query: { [conn.linkFieldname]: props.name },
	});
}
</script>
