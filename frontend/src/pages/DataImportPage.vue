<template>
	<AppLayout>
		<!-- A guided Data Import, modelled on Frappe Desk's own tool: pick what to
  import -> get a template and attach the file -> preview the parsed rows and
  warnings -> start the import -> watch progress and read the log. It drives
  Frappe core's Data Import doctype and its whitelisted methods
  (composables/useDataImport.js), so permissions and the import itself are
  Frappe's own. -->
		<div class="mx-auto flex max-w-5xl flex-col gap-6 pb-10 pt-2">
			<!-- Header -->
			<div class="flex flex-wrap items-center gap-3">
				<!-- desktop only: on a phone the system back button/gesture goes back -->
				<Button
					variant="ghost"
					icon-left="lucide-arrow-left"
					class="max-sm:hidden"
					@click="goBack"
					>Back</Button
				>
				<h1 class="type-page-title">
					{{ isNew && !doc ? "New Data Import" : doc?.name || "Data Import" }}
				</h1>
				<Badge v-if="doc" :label="status" :theme="statusTheme" />
				<div class="ml-auto flex items-center gap-2">
					<Button
						v-if="running"
						variant="subtle"
						theme="red"
						:loading="stopping"
						@click="stop"
						>Stop import</Button
					>
					<Button
						v-else-if="canStart"
						variant="solid"
						icon-left="lucide-play"
						:loading="starting"
						:disabled="!preview || hasBlockingProblem"
						@click="start"
					>
						{{ status === "Pending" ? "Start import" : "Re-run import" }}
					</Button>
				</div>
			</div>

			<ErrorMessage v-if="error" :message="error" />

			<!-- 1. Setup -->
			<section class="rounded-lg border border-outline-gray-1 bg-surface-white p-5">
				<div class="mb-4 flex items-center gap-2">
					<span
						class="flex size-5 items-center justify-center rounded-full bg-surface-gray-9 text-xs font-medium text-ink-base"
						>1</span
					>
					<h2 class="type-section-title">What are you importing?</h2>
				</div>
				<div class="grid gap-4 sm:grid-cols-2">
					<FormControl
						type="select"
						label="Document type"
						:options="doctypeOptions"
						:model-value="form.reference_doctype"
						:disabled="locked"
						placeholder="Select a document type"
						@update:model-value="form.reference_doctype = $event"
					/>
					<FormControl
						type="select"
						label="Import type"
						:options="importTypes"
						:model-value="form.import_type"
						:disabled="locked"
						@update:model-value="form.import_type = $event"
					/>
				</div>
				<p class="mt-3 text-p-sm text-ink-gray-6">
					<b>Insert new records</b> adds rows from your file.
					<b>Update existing records</b> changes records whose ID matches a row in your
					file.
				</p>
				<div v-if="!locked" class="mt-4 flex justify-end">
					<Button
						variant="solid"
						:loading="saving"
						:disabled="!form.reference_doctype || !form.import_type || !setupDirty"
						@click="saveSetup"
					>
						{{ doc ? "Save changes" : "Continue" }}
					</Button>
				</div>
			</section>

			<!-- 2. File -->
			<section
				v-if="doc"
				class="rounded-lg border border-outline-gray-1 bg-surface-white p-5"
			>
				<div class="mb-4 flex items-center gap-2">
					<span
						class="flex size-5 items-center justify-center rounded-full bg-surface-gray-9 text-xs font-medium text-ink-base"
						>2</span
					>
					<h2 class="type-section-title">Get a template and attach your file</h2>
				</div>

				<div class="grid gap-6 md:grid-cols-2">
					<div class="space-y-3">
						<p class="text-p-sm text-ink-gray-6">
							Start from a template so the column headings match
							{{ doc.reference_doctype }}.
						</p>
						<div class="grid grid-cols-2 gap-3">
							<FormControl
								type="select"
								label="Columns"
								:options="templateFieldOptions"
								v-model="tpl.fields"
							/>
							<FormControl
								type="select"
								label="Contents"
								:options="templateRecordOptions"
								v-model="tpl.records"
							/>
						</div>
						<FormControl
							type="select"
							label="Format"
							:options="templateFormatOptions"
							v-model="tpl.fileType"
						/>
						<Button
							icon-left="lucide-download"
							:loading="downloadingTemplate"
							@click="getTemplate"
							>Download template</Button
						>
					</div>

					<div class="space-y-3">
						<p class="text-p-sm text-ink-gray-6">
							Attach the filled-in Excel or CSV file.
						</p>
						<div
							v-if="doc.import_file"
							class="flex items-center gap-2 rounded-md bg-surface-gray-1 px-3 py-2"
						>
							<span
								class="lucide-file-spreadsheet size-4 shrink-0 text-ink-gray-6"
								aria-hidden="true"
							/>
							<a
								:href="doc.import_file"
								target="_blank"
								class="min-w-0 flex-1 truncate text-p-sm text-ink-gray-8 hover:underline"
							>
								{{ doc.import_file.split("/").pop() }}
							</a>
							<Button
								v-if="!locked"
								variant="ghost"
								size="sm"
								icon="lucide-x"
								tooltip="Remove file"
								@click="removeFile"
							/>
						</div>
						<FileUploader
							v-else
							file-types=".csv,.xlsx,.xls"
							:upload-args="{
								doctype: 'Data Import',
								docname: doc.name,
								private: true,
							}"
							@success="onUploaded"
						>
							<template #default="{ uploading, progress, openFileSelector }">
								<button
									type="button"
									class="flex w-full flex-col items-center gap-1 rounded-md border border-dashed border-outline-gray-2 px-4 py-6 text-center transition hover:bg-surface-gray-1"
									:disabled="uploading"
									@click="openFileSelector"
								>
									<span
										class="lucide-upload size-5 text-ink-gray-5"
										aria-hidden="true"
									/>
									<span class="text-p-sm font-medium text-ink-gray-8">
										{{
											uploading
												? `Uploading ${progress}%`
												: "Choose a file to upload"
										}}
									</span>
									<span class="text-p-xs text-ink-gray-5"
										>.xlsx, .xls or .csv</span
									>
								</button>
							</template>
						</FileUploader>
					</div>
				</div>
			</section>

			<!-- 3. Preview -->
			<section
				v-if="doc?.import_file"
				class="rounded-lg border border-outline-gray-1 bg-surface-white p-5"
			>
				<div class="mb-4 flex items-center gap-2">
					<span
						class="flex size-5 items-center justify-center rounded-full bg-surface-gray-9 text-xs font-medium text-ink-base"
						>3</span
					>
					<h2 class="type-section-title">Preview</h2>
					<Button
						class="ml-auto"
						variant="ghost"
						size="sm"
						icon-left="lucide-refresh-cw"
						:loading="previewLoading"
						@click="loadPreview"
					>
						Reload
					</Button>
				</div>

				<SkeletonTable v-if="previewLoading && !preview" :rows="6" :cols="5" dense />
				<ErrorMessage v-else-if="previewError" :message="previewError" />
				<template v-else-if="preview">
					<div
						v-if="preview.warnings?.length"
						class="mb-4 rounded-md border border-outline-amber-2 bg-surface-amber-1 p-3"
					>
						<p
							class="mb-1.5 flex items-center gap-1.5 text-p-sm font-medium text-ink-amber-3"
						>
							<span class="lucide-triangle-alert size-4" aria-hidden="true" />
							{{ preview.warnings.length }}
							{{ preview.warnings.length === 1 ? "issue" : "issues" }} to review
						</p>
						<ul class="max-h-40 space-y-1 overflow-y-auto text-p-sm text-ink-gray-8">
							<li v-for="(w, i) in preview.warnings" :key="i">
								<span v-if="w.row" class="font-medium">Row {{ w.row }}: </span>
								<span v-else-if="w.col" class="font-medium"
									>Column {{ w.col }}:
								</span>
								<span>{{ plain(w.message) }}</span>
							</li>
						</ul>
					</div>
					<p v-else class="mb-4 flex items-center gap-1.5 text-p-sm text-ink-green-3">
						<span class="lucide-circle-check size-4" aria-hidden="true" /> No issues
						found.
					</p>

					<div class="overflow-x-auto rounded-md border border-outline-gray-1">
						<table class="w-full min-w-max text-p-sm">
							<thead>
								<tr class="bg-surface-gray-1 text-left text-ink-gray-6">
									<th
										v-for="(c, i) in preview.columns"
										:key="i"
										class="px-3 py-2 font-medium"
									>
										<div class="whitespace-nowrap">{{ c.header_title }}</div>
										<div
											v-if="i > 0 && c.skip_import"
											class="text-p-xs font-normal text-ink-amber-3"
										>
											Not imported
										</div>
										<div
											v-else-if="
												i > 0 && c.df && c.df.label !== c.header_title
											"
											class="text-p-xs font-normal text-ink-gray-5"
										>
											{{ c.df.label }}
										</div>
									</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-outline-gray-1">
								<tr v-for="(row, r) in preview.data" :key="r">
									<td
										v-for="(cell, c) in row"
										:key="c"
										class="px-3 py-2 text-ink-gray-8"
										:class="c === 0 && 'text-ink-gray-5'"
									>
										{{ cell ?? "" }}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
					<p class="mt-2 text-p-xs text-ink-gray-5">
						Showing {{ preview.data.length }} of
						{{ preview.total_number_of_rows }} rows.
					</p>
				</template>
			</section>

			<!-- 4. Progress + log -->
			<section
				v-if="doc && (running || hasRun)"
				class="rounded-lg border border-outline-gray-1 bg-surface-white p-5"
			>
				<div class="mb-4 flex items-center gap-2">
					<span
						class="flex size-5 items-center justify-center rounded-full bg-surface-gray-9 text-xs font-medium text-ink-base"
						>4</span
					>
					<h2 class="type-section-title">
						{{ running ? "Importing…" : "Result" }}
					</h2>
					<Button
						v-if="stats.failed"
						class="ml-auto"
						variant="subtle"
						size="sm"
						icon-left="lucide-download"
						@click="exportErrors"
					>
						Export rows with errors
					</Button>
				</div>

				<div class="mb-1 flex justify-between text-p-sm text-ink-gray-6">
					<span
						>{{ stats.processed_records || 0 }} of
						{{ stats.total_records || "?" }} rows processed</span
					>
					<span>{{ percent }}%</span>
				</div>
				<div class="h-1.5 w-full overflow-hidden rounded-full bg-surface-gray-2">
					<div
						class="h-full rounded-full bg-surface-green-7 transition-all"
						:style="{ width: `${percent}%` }"
					/>
				</div>
				<div class="mt-3 flex gap-6 text-p-sm">
					<span class="text-ink-green-3">{{ stats.success || 0 }} succeeded</span>
					<span :class="stats.failed ? 'text-ink-red-4' : 'text-ink-gray-5'"
						>{{ stats.failed || 0 }} failed</span
					>
				</div>

				<div v-if="!running" class="mt-5">
					<div class="mb-2 flex items-center gap-1">
						<Button
							v-for="f in logFilters"
							:key="f.value"
							size="sm"
							:variant="logFilter === f.value ? 'subtle' : 'ghost'"
							@click="setLogFilter(f.value)"
						>
							{{ f.label }}
						</Button>
					</div>
					<p v-if="!logs.length" class="py-4 text-center text-p-sm text-ink-gray-5">
						No log entries.
					</p>
					<div v-else class="overflow-x-auto rounded-md border border-outline-gray-1">
						<table class="w-full text-p-sm">
							<thead>
								<tr class="bg-surface-gray-1 text-left text-ink-gray-6">
									<th class="px-3 py-2 font-medium">Row</th>
									<th class="px-3 py-2 font-medium">Status</th>
									<th class="px-3 py-2 font-medium">Record</th>
									<th class="px-3 py-2 font-medium">Message</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-outline-gray-1">
								<tr v-for="(l, i) in logs" :key="i" class="align-top">
									<td class="px-3 py-2 text-ink-gray-6">{{ l.rows }}</td>
									<td class="px-3 py-2">
										<Badge
											:label="l.success ? 'Success' : 'Failed'"
											:theme="l.success ? 'green' : 'red'"
											size="sm"
										/>
									</td>
									<td class="px-3 py-2 text-ink-gray-8">
										{{ l.docname || "—" }}
									</td>
									<td class="px-3 py-2 text-ink-gray-7">{{ l.message }}</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</section>
		</div>
	</AppLayout>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { Badge, Button, ErrorMessage, FileUploader, FormControl } from "frappe-ui";
import AppLayout from "@/layouts/AppLayout.vue";
import SkeletonTable from "@/components/SkeletonTable.vue";
import { pageTitle } from "@/data/pageTitle";
import {
	createImport,
	downloadErroredRows,
	downloadTemplate,
	getImport,
	getImportableDoctypes,
	getLogs,
	getPreview,
	getStatus,
	startImport,
	stopImport,
	updateImport,
} from "@/composables/useDataImport";

const props = defineProps({ name: { type: String, default: "" } });
const router = useRouter();
const isNew = computed(() => !props.name);

const doc = ref(null);
const error = ref("");
const doctypes = ref([]);
const form = reactive({ reference_doctype: "", import_type: "Insert New Records" });
const saving = ref(false);

const importTypes = ["Insert New Records", "Update Existing Records"].map((v) => ({
	label: v,
	value: v,
}));
const doctypeOptions = computed(() => doctypes.value.map((d) => ({ label: d, value: d })));

// Template options (a subset of Frappe's export dialog)
const tpl = reactive({ fields: "Mandatory", records: "blank_template", fileType: "Excel" });
const templateFieldOptions = [
	{ label: "Mandatory fields", value: "Mandatory" },
	{ label: "All fields", value: "All" },
];
const templateRecordOptions = [
	{ label: "Blank template", value: "blank_template" },
	{ label: "Existing records", value: "all" },
];
const templateFormatOptions = [
	{ label: "Excel (.xlsx)", value: "Excel" },
	{ label: "CSV", value: "CSV" },
];
const downloadingTemplate = ref(false);

const status = computed(() => doc.value?.status || "Pending");
const running = computed(() => status.value === "In Progress");
const hasRun = computed(() =>
	["Success", "Partial Success", "Error", "Timed Out"].includes(status.value)
);
// The setup can be changed until an import has run (re-runs keep their setup).
const locked = computed(() => !!doc.value && (running.value || hasRun.value));
const setupDirty = computed(
	() =>
		!doc.value ||
		form.reference_doctype !== doc.value.reference_doctype ||
		form.import_type !== doc.value.import_type
);
const canStart = computed(() => !!doc.value?.import_file);
const statusTheme = computed(
	() =>
		({
			Pending: "gray",
			"In Progress": "blue",
			Success: "green",
			"Partial Success": "amber",
			Error: "red",
			"Timed Out": "red",
		}[status.value] || "gray")
);

const plain = (html) => String(html ?? "").replace(/<[^>]+>/g, "");

function goBack() {
	router.push({ path: "/data-import" });
}

async function loadDoc(name) {
	doc.value = await getImport(name);
	form.reference_doctype = doc.value.reference_doctype;
	form.import_type = doc.value.import_type;
	pageTitle.value = doc.value.name;
}

async function saveSetup() {
	error.value = "";
	saving.value = true;
	try {
		if (doc.value) {
			doc.value = await updateImport(doc.value.name, { ...form });
			preview.value = null;
			if (doc.value.import_file) loadPreview();
		} else {
			const created = await createImport({ ...form });
			router.replace({ path: `/data-import/${encodeURIComponent(created.name)}` });
		}
	} catch (e) {
		error.value = e.message;
	} finally {
		saving.value = false;
	}
}

async function getTemplate() {
	error.value = "";
	downloadingTemplate.value = true;
	try {
		await downloadTemplate(doc.value.reference_doctype, {
			fields: tpl.fields,
			records: tpl.records,
			fileType: tpl.fileType,
		});
	} catch (e) {
		error.value = e.message;
	} finally {
		downloadingTemplate.value = false;
	}
}

async function onUploaded(file) {
	error.value = "";
	try {
		doc.value = await updateImport(doc.value.name, { import_file: file.file_url });
		await loadPreview();
	} catch (e) {
		error.value = e.message;
	}
}

async function removeFile() {
	error.value = "";
	try {
		doc.value = await updateImport(doc.value.name, { import_file: "" });
		preview.value = null;
	} catch (e) {
		error.value = e.message;
	}
}

// Preview
const preview = ref(null);
const previewLoading = ref(false);
const previewError = ref("");
// Row-level warnings are shown but don't block (the server blocks anything
// that really can't import); a missing file or a failed parse does.
const hasBlockingProblem = computed(() => !!previewError.value);

async function loadPreview() {
	if (!doc.value?.import_file) return;
	previewLoading.value = true;
	previewError.value = "";
	try {
		preview.value = (await getPreview(doc.value.name)) || null;
	} catch (e) {
		preview.value = null;
		previewError.value = e.message;
	} finally {
		previewLoading.value = false;
	}
}

// Run / progress
const starting = ref(false);
const stopping = ref(false);
const stats = ref({});
const percent = computed(() => {
	const total = Number(stats.value.total_records) || 0;
	if (!total) return hasRun.value ? 100 : 0;
	return Math.min(100, Math.round(((stats.value.processed_records || 0) / total) * 100));
});
let timer = null;

async function start() {
	error.value = "";
	starting.value = true;
	try {
		await startImport(doc.value.name);
		// Frappe marks it In Progress server-side once the job begins; poll until it settles.
		doc.value = { ...doc.value, status: "In Progress" };
		poll();
	} catch (e) {
		error.value = e.message;
	} finally {
		starting.value = false;
	}
}

async function stop() {
	stopping.value = true;
	try {
		await stopImport(doc.value.name);
		await refresh();
	} catch (e) {
		error.value = e.message;
	} finally {
		stopping.value = false;
	}
}

async function refresh() {
	stats.value = (await getStatus(doc.value.name)) || {};
	doc.value = await getImport(doc.value.name);
	if (!running.value) loadLogs();
}

function poll() {
	clearTimeout(timer);
	timer = setTimeout(async () => {
		try {
			stats.value = (await getStatus(doc.value.name)) || {};
			const fresh = await getImport(doc.value.name);
			// Keep our optimistic "In Progress" until the server has caught up with a status of its own.
			doc.value =
				fresh.status === "Pending" && running.value
					? { ...fresh, status: "In Progress" }
					: fresh;
			if (running.value) poll();
			else loadLogs();
		} catch (e) {
			error.value = e.message;
		}
	}, 1500);
}

// Log
const logs = ref([]);
const logFilter = ref("all");
const logFilters = [
	{ label: "All", value: "all" },
	{ label: "Failed", value: "failed" },
	{ label: "Success", value: "success" },
];

function parseJson(value, fallback) {
	try {
		return value ? JSON.parse(value) : fallback;
	} catch {
		return fallback;
	}
}

async function loadLogs() {
	try {
		const rows = (await getLogs(doc.value.name, logFilter.value)) || [];
		logs.value = rows.map((l) => {
			const messages = parseJson(l.messages, []);
			const first = Array.isArray(messages) && messages.length ? messages[0] : null;
			const text =
				first?.message ||
				(typeof first === "string" ? first : "") ||
				(l.exception || "").split("\n").pop() ||
				"";
			return {
				success: !!l.success,
				docname: l.docname,
				rows: parseJson(l.row_indexes, []).join(", "),
				message: String(text).replace(/<[^>]+>/g, ""),
			};
		});
	} catch (e) {
		error.value = e.message;
	}
}

function setLogFilter(value) {
	logFilter.value = value;
	loadLogs();
}

async function exportErrors() {
	try {
		await downloadErroredRows(doc.value.name);
	} catch (e) {
		error.value = e.message;
	}
}

onMounted(async () => {
	pageTitle.value = isNew.value ? "New Data Import" : props.name;
	try {
		doctypes.value = (await getImportableDoctypes()) || [];
		if (!isNew.value) {
			await loadDoc(props.name);
			stats.value = (await getStatus(props.name)) || {};
			if (doc.value.import_file) loadPreview();
			if (running.value) poll();
			else if (hasRun.value) loadLogs();
		}
	} catch (e) {
		error.value = e.message;
	}
});

watch(status, (s, prev) => {
	if (prev === "In Progress" && s !== "In Progress") loadLogs();
});

onBeforeUnmount(() => clearTimeout(timer));
</script>
