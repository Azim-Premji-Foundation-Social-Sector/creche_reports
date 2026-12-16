import { computed, ref, unref } from "vue";

// Click-to-sort for a list or table. `sort` is { key, dir } or null (the
// list's own order). `valueOf(row, key)` gives the value compared for a
// column: numbers compare as numbers, anything else as text (numeric-aware,
// case-insensitive). Empty values (null, undefined, "", NaN) always go last,
// whichever way the column is sorted. Ties keep the list's own order.
export function compareBy(valueOf, sort) {
	if (!sort) return null;
	const sign = sort.dir === "asc" ? 1 : -1;
	const empty = (v) => v == null || v === "" || Number.isNaN(v);
	return (a, b) => {
		const x = valueOf(a, sort.key);
		const y = valueOf(b, sort.key);
		if (empty(x) || empty(y)) return empty(x) === empty(y) ? 0 : empty(x) ? 1 : -1;
		const c =
			typeof x === "number" && typeof y === "number"
				? x === y
					? 0
					: x < y
					? -1
					: 1
				: String(x).localeCompare(String(y), undefined, {
						numeric: true,
						sensitivity: "base",
				  });
		return c * sign;
	};
}

export function sortList(list, valueOf, sort) {
	const cmp = compareBy(valueOf, sort);
	if (!cmp) return list;
	return list
		.map((r, i) => [r, i])
		.sort(([a, i], [b, j]) => cmp(a, b) || i - j)
		.map(([r]) => r);
}

// `rows`: array, ref or getter. `initial`: { key, dir } (or a getter for one)
// to start from; reset() goes back to it. A first click on a column sorts it
// `firstDir(key)` (default: text A-Z, figures largest first), a second click
// flips it.
export function useTableSort(rows, valueOf, { initial = null, firstDir } = {}) {
	const start = () => {
		const v = typeof initial === "function" ? initial() : initial;
		return v ? { ...v } : null;
	};
	const sort = ref(start());
	function toggle(key) {
		const s = sort.value;
		sort.value =
			s?.key === key
				? { key, dir: s.dir === "asc" ? "desc" : "asc" }
				: { key, dir: firstDir ? firstDir(key) : "asc" };
	}
	function reset() {
		sort.value = start();
	}
	const sorted = computed(() => {
		const list = typeof rows === "function" ? rows() : unref(rows);
		return sortList(list || [], valueOf, sort.value);
	});
	// For a header cell's aria-sort.
	const ariaSort = (key) =>
		sort.value?.key === key ? (sort.value.dir === "asc" ? "ascending" : "descending") : "none";
	return { sort, toggle, reset, sorted, ariaSort };
}
