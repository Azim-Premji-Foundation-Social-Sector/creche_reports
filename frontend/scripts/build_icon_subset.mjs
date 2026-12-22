// Also writes src/data/feather-subset.json - see src/shims/feather-icons.js.
// Writes src/data/lucide-subset.json: the Lucide icons this app references
// by name (any quoted token in src/ or sidebar fixtures that is a Lucide
// icon name). LucideIcon.vue renders these from the small static map and
// lazy-loads the full ~450 kB set only for a name that is not in it (e.g.
// an icon typed into a Creche Sidebar Item in Desk). Re-run after adding icons:
//   node scripts/build_icon_subset.mjs
import fs from "fs";
import path from "path";
const all = JSON.parse(
  fs.readFileSync("node_modules/lucide-static/icon-nodes.json", "utf8")
);
const roots = ["src", "../creche_reports"];
const names = new Set();
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (
      ["node_modules", "public", "__pycache__", ".git", "assets"].includes(
        e.name
      )
    )
      continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (
      /\.(vue|js|py|json|ts)$/.test(e.name) &&
      !p.endsWith("lucide-subset.json")
    ) {
      for (const m of fs
        .readFileSync(p, "utf8")
        .matchAll(/["'`]([a-z][a-z0-9-]{1,40})["'`]/g))
        if (all[m[1]]) names.add(m[1]);
    }
  }
};
roots.forEach(walk);
// Icons that live only in the database (Creche Sidebar Item.icon, set in
// Desk) are not in any source file - list them here. Anything missing still
// works via the lazy full set, it just costs that chunk's download.
for (const n of [
  "clipboard-list",
  "layout-dashboard",
  "folder-up",
  "dollar-sign",
  "briefcase",
  "house",
  "file-text",
  "file-spreadsheet",
  "wallet",
  "users",
  "settings",
  "bar-chart-3",
  "chart-column",
  "landmark",
  "receipt",
  "banknote",
  "building-2",
  "map-pin",
  "list",
  "layout-grid",
])
  if (all[n]) names.add(n);
// aliases/keys used through template literals in navIcon.js etc. are
// covered by the lazy fallback.
const subset = Object.fromEntries([...names].sort().map((n) => [n, all[n]]));
fs.mkdirSync("src/data", { recursive: true });
fs.writeFileSync("src/data/lucide-subset.json", JSON.stringify(subset));
console.log(
  Object.keys(subset).length,
  "icons,",
  (JSON.stringify(subset).length / 1024).toFixed(1),
  "kB"
);

// --- feather-icons (used by frappe-ui's FeatherIcon: Button/Dialog/...) ----
// Every quoted token in frappe-ui's sources and ours that is a Feather name,
// plus a few common ones; unknown names render frappe-ui's own 'circle'.
const feather = JSON.parse(
  fs.readFileSync("node_modules/feather-icons/dist/icons.json", "utf8")
);
const fnames = new Set([
  "circle",
  "x",
  "check",
  "plus",
  "minus",
  "chevron-down",
  "chevron-up",
  "chevron-left",
  "chevron-right",
  "search",
  "calendar",
  "clock",
  "trash-2",
  "copy",
  "edit",
  "edit-2",
  "arrow-up",
  "arrow-down",
  "arrow-left",
  "arrow-right",
  "more-horizontal",
  "more-vertical",
  "external-link",
  "download",
  "upload",
  "filter",
  "settings",
  "info",
  "alert-circle",
  "alert-triangle",
  "check-circle",
  "x-circle",
  "loader",
  "refresh-cw",
  "eye",
  "eye-off",
  "lock",
  "user",
  "users",
  "mail",
  "link",
  "file",
  "file-text",
  "home",
  "menu",
]);
const scan = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (!["node_modules", "assets"].includes(e.name)) scan(p);
    } else if (/\.(vue|js|ts)$/.test(e.name) && !/\.story\./.test(e.name))
      for (const m of fs
        .readFileSync(p, "utf8")
        .matchAll(/["'`]([a-z][a-z0-9-]{0,40})["'`]/g))
        if (feather[m[1]]) fnames.add(m[1]);
  }
};
["src", "node_modules/frappe-ui/src"].forEach(scan);
const fsubset = Object.fromEntries(
  [...fnames].sort().map((n) => [n, feather[n]])
);
fs.writeFileSync("src/data/feather-subset.json", JSON.stringify(fsubset));
console.log(
  Object.keys(fsubset).length,
  "feather icons,",
  (JSON.stringify(fsubset).length / 1024).toFixed(1),
  "kB"
);
