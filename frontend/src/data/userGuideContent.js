// User Guide content - one entry per app page, rendered by pages/UserGuide.vue
// in this order. Modelled on Budget MIS's own user guide
// (budget_mis/frontend/src/data/userGuideContent.js).
//
// Add an entry (icon, one-line summary, and screenshots under
// src/assets/user-guide/, cropped to the app's own screen, no browser
// chrome) for each page covered. Screenshots are imported, not referenced by
// a public/ path, so Vite gives each a content-hashed URL and a replaced
// screenshot is never served stale.
//
// `html` is static markup written by us, never user input - it goes through
// v-html only for simple formatting (bold, lists, inline screenshots).
//
// `route` is the Creche Sidebar Item route slug the topic documents. A topic
// with a `route` only shows when the signed-in user's own sidebar
// (get_sidebar_items, already role-filtered server-side) has that page, so
// nobody reads about - or opens by URL - a page they cannot use. A topic
// without one (About, Login, Navigation, ...) shows for everyone.
// `group` is the heading the topic sits under on the guide's index.
import loginImage from "@/assets/user-guide/login.webp";
import loginForgotImage from "@/assets/user-guide/login-forgot.webp";
import dashboardImage from "@/assets/user-guide/dashboard.webp";
import dashboardFacetImage from "@/assets/user-guide/dashboard-facet.webp";
import dashboardMetricImage from "@/assets/user-guide/dashboard-metric.webp";
import dashboardCashImage from "@/assets/user-guide/dashboard-cash.webp";
import sidebarOpenImage from "@/assets/user-guide/sidebar-open.webp";
import profileMenuImage from "@/assets/user-guide/profile-menu.webp";
import searchImage from "@/assets/user-guide/search.webp";
import flowImage from "@/assets/user-guide/flow.webp";
import mobileDashboardImage from "@/assets/user-guide/mobile-dashboard.webp";
import mobileMenuImage from "@/assets/user-guide/mobile-menu.webp";
import listFilterImage from "@/assets/user-guide/list-filter.webp";
import listColumnsImage from "@/assets/user-guide/list-columns.webp";
import budgetListImage from "@/assets/user-guide/budget-list.webp";
import budgetFormImage from "@/assets/user-guide/budget-form.webp";
import utilisationListImage from "@/assets/user-guide/utilisation-list.webp";
import utilisationFormImage from "@/assets/user-guide/utilisation-form.webp";
import disbursementFormImage from "@/assets/user-guide/disbursement-form.webp";
import caregiverFormImage from "@/assets/user-guide/caregiver-form.webp";
import partnersFormImage from "@/assets/user-guide/partners-form.webp";
import reportImage from "@/assets/user-guide/report.webp";
import reportBudgetWiseImage from "@/assets/user-guide/report-budget-wise.webp";
import budgetTemplateImage from "@/assets/user-guide/budget-template.webp";
import utilisationTemplateImage from "@/assets/user-guide/utilisation-template.webp";
import dataImportListImage from "@/assets/user-guide/data-import-list.webp";
import dataImportNewImage from "@/assets/user-guide/data-import-new.webp";
import helpdeskNewTicketImage from "@/assets/user-guide/helpdesk-new-ticket.webp";
import helpdeskProjectImage from "@/assets/user-guide/helpdesk-project.webp";
import helpdeskPriorityImage from "@/assets/user-guide/helpdesk-priority.webp";
import helpdeskCategoriesImage from "@/assets/user-guide/helpdesk-categories.webp";
import helpdeskTicketFilledImage from "@/assets/user-guide/helpdesk-ticket-filled.webp";
import iconNodes from "@/data/lucide-subset.json";

// A small inline Lucide SVG for use inside an `html` string, e.g.
// `${icon("search")}` - LucideIcon.vue cannot be used in v-html markup.
// Reads the same static subset LucideIcon.vue uses; every name below is a
// literal, so scripts/build_icon_subset.mjs picks it up.
export function icon(name) {
	const children = iconNodes[name];
	if (!children) return "";
	const inner = children
		.map(([tag, attrs]) => {
			const attrStr = Object.entries(attrs)
				.map(([k, v]) => `${k}="${v}"`)
				.join(" ");
			return `<${tag} ${attrStr}/>`;
		})
		.join("");
	return `<svg class="guide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

// An inline screenshot inside an article. `narrow` keeps a small or phone
// screenshot at a readable size instead of stretching it to full width.
function shot(src, alt, narrow = false) {
	return `<img src="${src}" alt="${alt}" class="guide-inline-image${
		narrow ? " guide-inline-image-narrow" : ""
	}" loading="lazy" />`;
}

export const GUIDE_GROUP_ORDER = [
	"Getting started",
	"Dashboard",
	"Records",
	"Reports",
	"Data import",
	"Help",
];

export const GUIDE_SECTIONS = [
	{
		id: "about",
		group: "Getting started",
		title: "Creche Finance MIS",
		icon: "book-open",
		summary: "What this app is and who it's for.",
		html: `
      <p><strong>Creche Finance MIS</strong> is the Azim Premji Foundation's app for tracking money given to creche partners: the budget approved for each partner, the amounts disbursed to them, and what they report as spent (utilised) every month. Everyone - the finance team and the partners themselves - works from the same records, so there is one correct set of numbers instead of separate spreadsheets.</p>

      <h3>What you can do here</h3>
      <ul>
        <li>${icon(
			"layout-dashboard"
		)}<strong>See the big picture</strong> - the Dashboard shows approved, disbursed and utilised amounts, reports that are late, and where the money goes on a map of India, for any date range and filter.</li>
        <li>${icon(
			"indian-rupee"
		)}<strong>Keep budgets</strong> - each Creche Budget records a partner's grant, its creches, dates and the amount approved for every expense line.</li>
        <li>${icon(
			"send"
		)}<strong>Record disbursements</strong> - every payment released to a partner against a budget.</li>
        <li>${icon(
			"chart-pie"
		)}<strong>Report utilisation</strong> - partners file a monthly utilisation report: what was spent per expense line, and the bank and cash balance at month end.</li>
        <li>${icon(
			"dollar-sign"
		)}<strong>Track caregiver pay</strong> - salary ranges and benefits (PF, ESI, insurance, TDS) for each partner's caregivers.</li>
        <li>${icon(
			"clipboard-list"
		)}<strong>Run reports</strong> - the Budget Utilisation Report compares budget, disbursement and utilisation by partner, budget, state, district or block, and exports to Excel.</li>
        <li>${icon(
			"upload"
		)}<strong>Bring data in from Excel</strong> - download a ready-made template, fill it in, and upload it, instead of typing every line by hand.</li>
      </ul>

      <h3>How the numbers fit together</h3>
      <ul>
        <li>${icon(
			"wallet"
		)}<strong>Approved</strong> - the total of a budget's expense lines, spread evenly over the months the budget runs.</li>
        <li>${icon(
			"send"
		)}<strong>Disbursed</strong> (partners see <strong>Received</strong>) - the money actually released to the partner.</li>
        <li>${icon(
			"chart-pie"
		)}<strong>Utilised</strong> - what the partner reported as spent in their monthly utilisation reports.</li>
        <li>${icon(
			"landmark"
		)}<strong>Bank balance</strong> - disbursed minus utilised is what <em>should</em> be in the partner's account; the utilisation report also says what <em>is</em> there, and the app shows the gap.</li>
      </ul>
      <p>A month's utilisation report is due on the <strong>5th of the following month</strong>. A month with no report after that date counts as late.</p>

      <h3>Who it's for</h3>
      <p>What you see depends on your role - nothing to set up yourself:</p>
      <ul>
        <li>${icon(
			"shield"
		)}<strong>Finance staff</strong> (Finance Head, SPOCS, PFO) see every partner, run the Budget Utilisation Report, and import budgets.</li>
        <li>${icon(
			"shield"
		)}<strong>Creche partners</strong> see only their own budgets. They file utilisation reports and can view their budgets and disbursements. Once a budget is <strong>Closed</strong>, a partner can still view it but can no longer change it or anything filed under it.</li>
      </ul>
      <p>So two people can open the same page and see different records, or one may not see a menu item at all. That is the app working as intended. This guide also only lists the pages your own role can open.</p>

      <h3>How this guide is organized</h3>
      <p>Each topic covers one page of the app, in roughly the order you would use them: signing in and finding your way around first, then the Dashboard, the records, reports and imports. Use <strong>On this page</strong> to jump within a topic, and the arrows at the bottom (or the <strong>Left/Right arrow keys</strong>) to move between topics.</p>
    `,
	},
	{
		id: "login",
		group: "Getting started",
		title: "Login",
		icon: "log-in",
		summary: "Signing in and resetting a forgotten password.",
		image: loginImage,
		html: `
      <p>This is the first screen you see. The left panel shows the app's name; the sign-in form is on the right. On a phone, the panel shrinks to a strip at the top.</p>

      <h3>Signing in</h3>
      <ul>
        <li>${icon(
			"mail"
		)}Type your <strong>Email</strong> - the address your account was created with.</li>
        <li>${icon(
			"lock"
		)}Type your <strong>Password</strong>. The eye button inside the field shows or hides what you typed.</li>
        <li>${icon("log-in")}Click <strong>Log in</strong>. You land on the Dashboard.</li>
        <li>${icon(
			"triangle-alert"
		)}If the details are wrong, the reason appears just above the button. Spaces before or after what you type are ignored, so check Caps Lock first.</li>
      </ul>

      <h3>Signing in with another account provider</h3>
      <p>If your organisation has set one up, a <strong>Sign in with ...</strong> button appears under <strong>or continue with</strong>. Click it to sign in on the provider's own page; you come back to the app afterwards. If you don't see the button, use your email and password.</p>

      <h3>Forgot your password?</h3>
      <p>Click <strong>Forgot password?</strong> under the password field. In the <strong>Reset Password</strong> box, check your email address and click <strong>Send reset link</strong>. If the address is registered, an email with a link to choose a new password is on its way.</p>
      ${shot(loginForgotImage, "The Reset Password box")}

      <h3>Staying signed in</h3>
      <p>If your session ends (for example after a long time away), the app sends you back to this screen. Sign in again and carry on. To sign out yourself, use <strong>Log out</strong> in the account menu - see <em>Finding your way around</em>.</p>
    `,
	},
	{
		id: "navigation",
		group: "Getting started",
		title: "Finding your way around",
		icon: "panel-left",
		summary: "The top bar, the sidebar, the account menu and the phone layout.",
		image: sidebarOpenImage,
		html: `
      <h3>The top bar</h3>
      <ul>
        <li>${icon(
			"house"
		)}<strong>Logo and breadcrumbs</strong> - the logo goes back to the Dashboard. The trail next to it shows where you are (Dashboard › module › list › record); click any step to go back to it.</li>
        <li>${icon(
			"search"
		)}<strong>Search</strong> - finds pages and records. Shortcut <strong>Ctrl+K</strong> (<strong>⌘K</strong> on a Mac). See <em>Search</em>.</li>
        <li>${icon(
			"sparkles"
		)}<strong>Ask Flow</strong> - the AI assistant, for questions about your data. See <em>Ask Flow</em>.</li>
        <li>${icon(
			"sun"
		)}<strong>Theme</strong> - switches between the light and dark look. Your choice is remembered on this device.</li>
        <li>${icon(
			"circle-user-round"
		)}<strong>Your picture</strong> - opens the account menu.</li>
      </ul>

      <h3>The sidebar</h3>
      <p>The sidebar on the left lists every page you can open. It starts as a narrow strip of icons - hover over an icon to see its name. Click the button at the bottom of the strip (<strong>Expand sidebar</strong>) to open it with names; it folds back when you click on the page, or with <strong>Collapse</strong>.</p>
      <ul>
        <li>${icon(
			"life-buoy"
		)}<strong>Support</strong> at the top: <strong>Help Desk</strong> and <strong>Notifications</strong>.</li>
        <li>${icon(
			"folder"
		)}<strong>Modules</strong> such as <strong>Home</strong> or <strong>Tools</strong> fold open to show their pages. A dot next to a closed module means the page you are on is inside it.</li>
        <li>${icon(
			"move-horizontal"
		)}Drag the sidebar's right edge to make it wider or narrower; double-click the edge to reset it.</li>
      </ul>
      <p>The menu is set up by your administrator, and pages your role cannot open are not shown.</p>

      <h3>The account menu</h3>
      ${shot(profileMenuImage, "The account menu")}
      <ul>
        <li>${icon(
			"user-round"
		)}<strong>My profile</strong> - your user details (name, picture, email).</li>
        <li>${icon(
			"key-round"
		)}<strong>Change password</strong> - asks for your current password, then the new one.</li>
        <li>${icon(
			"layout-grid"
		)}<strong>Switch to Desk</strong> - the full Frappe back office, for administrators.</li>
        <li>${icon("log-out")}<strong>Log out</strong> - signs you out on this device.</li>
      </ul>

      <h3>On a phone</h3>
      <p>On a phone, a floating bar at the bottom of the screen replaces the sidebar. Its four buttons are <strong>Home</strong> (the Dashboard), <strong>Search</strong>, <strong>Flow</strong> and <strong>Menu</strong>. Menu opens a sheet with every page, Support, your account options and Log out - swipe it down to close it. There are no Back buttons inside the app; use your phone's own back gesture or button.</p>
      <div class="guide-shot-row">
        ${shot(mobileDashboardImage, "The Dashboard on a phone", true)}
        ${shot(mobileMenuImage, "The Menu sheet on a phone", true)}
      </div>
    `,
	},
	{
		id: "search",
		group: "Getting started",
		title: "Search",
		icon: "search",
		summary: "Jump to any page or record from one box.",
		image: searchImage,
		html: `
      <p>Search opens one box that finds both pages and records, so you can get anywhere without going through the menu.</p>

      <h3>Opening it</h3>
      <ul>
        <li>${icon(
			"keyboard"
		)}Press <strong>Ctrl+K</strong> (<strong>⌘K</strong> on a Mac) on any page.</li>
        <li>${icon(
			"search"
		)}Or click the magnifier in the top bar, or the <strong>Search</strong> tab on a phone.</li>
      </ul>

      <h3>What it finds</h3>
      <ul>
        <li>${icon(
			"file-text"
		)}<strong>Pages</strong> - every page in your menu, listed before you type and narrowed down as you type.</li>
        <li>${icon(
			"database"
		)}<strong>Records</strong> - budgets, utilisation reports, disbursements, caregiver salary records and partners whose details match what you typed (up to 10). You only ever see records you are allowed to open.</li>
      </ul>
      <p>Use the <strong>Up/Down arrow keys</strong> and <strong>Enter</strong> to open a result, or click it. <strong>Esc</strong> closes the box.</p>
    `,
	},
	{
		id: "ask-flow",
		group: "Getting started",
		title: "Ask Flow",
		icon: "sparkles",
		summary: "Ask questions about budgets and utilisation in plain language.",
		image: flowImage,
		html: `
      <p><strong>Flow</strong> is an AI assistant you can ask about your data in plain language - for example "Which partners are late with their utilisation reports?" or "How much has been disbursed this financial year?".</p>

      <h3>Opening it</h3>
      <ul>
        <li>${icon(
			"sparkles"
		)}Click <strong>Ask Flow</strong> in the top bar, or the Flow tab on a phone.</li>
        <li>${icon(
			"keyboard"
		)}Or press <strong>Ctrl+I</strong> (<strong>⌘I</strong> on a Mac). The same keys close it.</li>
      </ul>
      <p>The panel opens on the right and the page makes room for it, so you can keep working while you ask. Click anywhere outside the panel to close it.</p>

      <h3>Choosing the right assistant</h3>
      <p>Pick <strong>Creche Reader</strong> in the panel. It is built for this app and can only <strong>read</strong> - it cannot create, change or delete anything. Other assistants in the list may be able to make changes, so use them only if you mean to.</p>

      <h3>What it can see</h3>
      <ul>
        <li>${icon(
			"shield"
		)}Flow reads data <strong>as you</strong>: it sees exactly the records you can see, and nothing more. A partner's questions only cover that partner's own budgets.</li>
        <li>${icon(
			"table"
		)}Answers come as text and tables. Ask for "a table by month" or "a chart" and you get a table or a simple bar chart drawn with text.</li>
        <li>${icon(
			"triangle-alert"
		)}Check important figures against the Dashboard or the report before you share them.</li>
      </ul>
    `,
	},
	{
		id: "dashboard",
		group: "Dashboard",
		route: "dashboard",
		title: "Dashboard",
		icon: "layout-dashboard",
		summary: "Approved, disbursed and utilised - by period, place and partner.",
		image: dashboardImage,
		html: `
      <p>The Dashboard is the first page after you sign in. It adds up every budget you can see for the dates and filters you choose. Partners see the same page for their own budgets, with <strong>Received</strong> in place of Disbursed and a banner when a utilisation report is late or due soon.</p>

      <h3>Choosing dates and filters</h3>
      <p>The row of boxes at the top sets what the whole page counts.</p>
      <ul>
        <li>${icon(
			"search"
		)}<strong>Search</strong> (the first box) - type two letters of a partner, budget, grant ID, state, district, block or status and pick a match to filter the page by it. Arrow keys and Enter work too. If your other filters leave nothing with that match, they are cleared and a message says so.</li>
        <li>${icon(
			"calendar"
		)}<strong>Start</strong> and <strong>End</strong> - the period. With Start blank (it shows <strong>All</strong>) the page starts at the first month of the earliest budget; End defaults to the end of this month.</li>
        <li>${icon(
			"list-filter"
		)}<strong>Budget status</strong>, <strong>Partners</strong>, <strong>Budget references</strong>, <strong>Grant IDs</strong>, <strong>States</strong>, <strong>Districts</strong>, <strong>Blocks</strong> - click one to pick values. Each value shows its approved budget under your other filters, the ones you picked come first and then the largest; values your other filters leave empty are hidden (greyed out while you search). The list has a search box, <strong>Select all</strong> and <strong>Clear</strong>, and <strong>Done</strong> closes it. The box then shows your choice (or how many you chose) with an <strong>x</strong> to remove it.</li>
        <li>${icon(
			"eraser"
		)}<strong>Clear filters</strong> removes every choice at once, including the Start and End dates. If your filters leave nothing, the page says so and offers <strong>Clear all filters</strong>.</li>
        <li>${icon(
			"link"
		)}Your dates and filters are kept in the page address: reload or bookmark it, or send the link to a colleague, and the page opens the same way. Your browser's <strong>Back</strong> button undoes the last change (everything picked in one filter list counts as one change).</li>
        <li>${icon(
			"hash"
		)}<strong>Full numbers</strong> shows exact rupee amounts instead of short forms like ₹1.2 Cr or ₹45 L.</li>
        <li>${icon("refresh-cw")}The round arrow button reloads the latest figures.</li>
      </ul>
      ${shot(dashboardFacetImage, "Picking partners in a filter")}

      <h3>Operational overview</h3>
      <p>Counts of <strong>Partners</strong>, <strong>Allocated budgets</strong>, <strong>Approved creches</strong>, <strong>Working states</strong>, <strong>Districts</strong> and <strong>Blocks</strong> for your current choices. Click a tile for the list behind it, with search and export. States, Districts and Blocks open a map you can drill into: click a state to see its districts, then a district to see its blocks, and <strong>Filter dashboard</strong> applies that place to the whole page.</p>

      <h3>Financial overview</h3>
      <ul>
        <li>${icon(
			"wallet"
		)}<strong>Total budget</strong> - the full budget of every active (not Closed) budget in view, whatever the dates.</li>
        <li>${icon(
			"wallet"
		)}<strong>Up to current month</strong> - the approved budget for the chosen dates (by default, up to the end of this month).</li>
        <li>${icon(
			"send"
		)}<strong>Disbursed</strong> - money released, with its share of Approved.</li>
        <li>${icon(
			"chart-pie"
		)}<strong>Utilised</strong> - reported spending. It turns red when it is more than was disbursed.</li>
        <li>${icon("hourglass")}<strong>Yet to disburse</strong> - approved minus disbursed.</li>
        <li>${icon(
			"landmark"
		)}<strong>Expected bank</strong> - disbursed minus utilised: what should still be with the partner.</li>
        <li>${icon(
			"banknote"
		)}<strong>Reported bank</strong> - the bank and cash balance partners reported, and the gap from the expected figure.</li>
      </ul>
      <p>Click any tile to see that figure broken down by budget, partner, state, month and more, together with the disbursements and utilisation reports behind it. Each entry links to its record.</p>
      ${shot(dashboardMetricImage, "Utilised broken down by budget reference")}
      <h3>Pending utilisation</h3>
      <p>Above <strong>Month by month</strong>, the <strong>Pending utilisation</strong> card shows how many partners have utilisation reports not filed, how many reports that is, the most overdue in days, and the month checked through. Only active budgets count, from their last disbursement up to the month before the End date. Click the card to see each partner's budgets and missing months, send a reminder email, or export the list to Excel.</p>

      <h3>States and Month by month</h3>
      <p><strong>States</strong> shades the map of India by Approved, Disbursed or Utilised (tabs above it). Hover over a state for its figures; click it to open that state's districts.</p>
      <p><strong>Month by month</strong> lists each month, newest first, with approved, disbursed, utilised, the running total and reports received. Click a column heading to sort, and a row for that month's details. Switch to <strong>Cash position</strong> to see the budget, money released and money spent so far as lines - the shaded gap is green while money is still with partners and red when they have spent more than they received - or to <strong>Monthly</strong> for side-by-side columns per month.</p>
      ${shot(dashboardCashImage, "The Cash position chart")}

      <h3>Looking deeper</h3>
      <p>Any row in a popup can open its own details, including <strong>Line items</strong>: approved against utilised for every main head, sub head and expense line in the period.</p>
    `,
	},
	{
		id: "lists-and-forms",
		group: "Records",
		title: "Working with lists and forms",
		icon: "table",
		summary: "Searching, filtering, sorting, and saving records.",
		image: budgetListImage,
		html: `
      <p>Budgets, utilisation reports, disbursements, caregiver salary records and partners all use the same list and form pages, so what you learn here works everywhere.</p>

      <h3>Finding records in a list</h3>
      <ul>
        <li>${icon(
			"search"
		)}<strong>Search by ID</strong> - type part of a record's ID, such as <strong>BGD-0007</strong>.</li>
        <li>${icon(
			"list-filter"
		)}The boxes next to it are quick filters for the most-used fields (on wider screens).</li>
        <li>${icon(
			"funnel"
		)}<strong>Filter</strong> - build your own conditions: <strong>Add a Filter</strong>, pick a field, a condition (Equals, Before, After, Like, In, ...) and a value, then <strong>Apply Filters</strong>. The button shows how many filters are on; <strong>Clear Filters</strong> removes them.</li>
        <li>${icon(
			"arrow-down-wide-narrow"
		)}The sort button (for example <strong>Created</strong>) picks the field to sort by, <strong>Ascending</strong> or <strong>Descending</strong>.</li>
        <li>${icon(
			"columns-3"
		)}<strong>Columns</strong> - add, remove, rename or drag to reorder columns. <strong>Reset to Default</strong> undoes your changes. Your choice is remembered in this browser.</li>
        <li>${icon("refresh-cw")}The round arrow reloads the list.</li>
      </ul>
      ${shot(listFilterImage, "The Filter box")}
      ${shot(listColumnsImage, "Choosing columns")}
      <p>At the bottom, choose 15, 30, 50 or 100 rows a page, or keep scrolling to load more. Click a row to open it. On a phone, each record is a card and Filter and Sort open from the bottom of the screen.</p>

      <h3>Deleting several records</h3>
      <p>Tick the boxes at the start of the rows, then click <strong>Delete</strong> in the bar that appears and confirm. This cannot be undone. You only see this if your role is allowed to delete.</p>

      <h3>Creating and editing a record</h3>
      <ul>
        <li>${icon("plus")}<strong>New</strong> (top right of a list) opens an empty form.</li>
        <li>${icon(
			"asterisk"
		)}Fields with a red <strong>*</strong> are required. Greyed-out fields fill themselves in - for example choosing a budget fills in its partner, grant and location.</li>
        <li>${icon(
			"link"
		)}A linked field (such as <strong>Partner ID</strong>) is a dropdown you can type in to search. The arrow next to it opens the linked record.</li>
        <li>${icon(
			"save"
		)}Click <strong>Save</strong> or press <strong>Ctrl+S</strong> (<strong>⌘S</strong>). A <strong>Not Saved</strong> badge shows while you have unsaved changes.</li>
        <li>${icon(
			"triangle-alert"
		)}If something is missing, the app names each field, for example "Total budget is required", and lists them under the form.</li>
        <li>${icon("copy")}Click the record ID next to the title to copy it.</li>
        <li>${icon(
			"trash-2"
		)}<strong>Delete</strong> removes the record for good, after asking you to confirm.</li>
      </ul>

      <h3>Tables inside a form</h3>
      <p>Some forms hold a table of lines, such as a budget's expense lines. Use <strong>Add Row</strong> to add a line, <strong>Search rows</strong> to find one, and the pencil to edit a row in a larger box. The <strong>⋯</strong> menu on a row offers <strong>Duplicate</strong>, <strong>Insert Above</strong>, <strong>Insert Below</strong> and <strong>Remove</strong>. Removed rows are only gone once you save.</p>

      <h3>Connections</h3>
      <p>A saved record may show <strong>Connections</strong> at the bottom: other records that point to it, such as the utilisation reports and disbursements filed under a budget. Click one to open it, or <strong>Add</strong> to create a new one already linked.</p>
    `,
	},
	{
		id: "creche-budget",
		group: "Records",
		route: "creche-budget",
		title: "Creche Budget",
		icon: "indian-rupee",
		summary: "A partner's grant, creches, dates and approved amounts.",
		image: budgetFormImage,
		html: `
      <p>A <strong>Creche Budget</strong> (IDs like <strong>BGD-0007</strong>) is the approved plan for one partner grant. Disbursements and utilisation reports are always filed against a budget. Open the list from <strong>Home › Creche Budget</strong> in the menu.</p>

      <h3>Partner and grant details</h3>
      <ul>
        <li>${icon(
			"tag"
		)}<strong>Budget reference name</strong> - the name everyone uses for this budget.</li>
        <li>${icon(
			"briefcase"
		)}<strong>Partner ID</strong> - the partner organisation; <strong>Partner Name</strong> fills in from it.</li>
        <li>${icon(
			"map-pin"
		)}<strong>Block</strong>, <strong>District</strong>, <strong>State</strong> - where the creches are.</li>
        <li>${icon(
			"hash"
		)}<strong>Grant ID</strong>, <strong>Financial year</strong>, <strong>No of creches</strong>.</li>
        <li>${icon(
			"calendar"
		)}<strong>Start Date</strong>, <strong>End Date</strong>, <strong>Date of approval</strong> - the budget is spread evenly over the months from start to end.</li>
        <li>${icon(
			"circle-dot"
		)}<strong>Budget Status</strong> - <strong>Active</strong> while the budget runs, <strong>Closed</strong> once it is finished. The Dashboard's Budget status filter uses it, and a partner can no longer change a closed budget or anything filed under it.</li>
      </ul>

      <h3>Budget items and allocated amount</h3>
      <p>The <strong>Budget Items List</strong> holds one row per expense line. Choose the <strong>Type of expenses ID</strong> and its type, main head and sub head fill in; then enter <strong>Year 1</strong>, <strong>Year 2</strong>, <strong>Year 3</strong> and the <strong>Total Amount</strong>. <strong>Total budget</strong> is the sum of the lines and cannot be typed in.</p>

      <h3>The easiest way to create a budget</h3>
      <p>A budget has a long list of expense lines, so finance staff normally create it from Excel instead of by hand: generate the file on <em>Budget Import Template</em>, fill in the amounts, and upload it with <em>Data Import</em>. The template already contains every expense line and the total formulas.</p>

      <h3>From a budget to its records</h3>
      <p>At the bottom of a saved budget, <strong>Connections</strong> lists its <strong>Creche Disbursement</strong> and <strong>Creche utilisation</strong> records.</p>
    `,
	},
	{
		id: "creche-utilisation",
		group: "Records",
		route: "creche-utilisation",
		title: "Creche Utilisation",
		icon: "chart-pie",
		summary: "The monthly report of what was spent.",
		image: utilisationFormImage,
		html: `
      <p>A <strong>Creche Utilisation</strong> record (IDs like <strong>CUT-0003</strong>) is a partner's report of what was spent from a budget in one month. One report is expected for every month a budget runs, due by the <strong>5th of the next month</strong>.</p>
      ${shot(utilisationListImage, "The Creche Utilisation list")}

      <h3>Filing a report</h3>
      <ul>
        <li>${icon(
			"tag"
		)}Choose the <strong>Budget reference ID</strong>. Partner, grant, location, number of creches and budget status fill in from the budget.</li>
        <li>${icon(
			"calendar"
		)}Set the <strong>Financial year</strong> and <strong>Month</strong> the report is for (and the <strong>Date</strong>), and the <strong>No of running creches</strong> that month.</li>
        <li>${icon(
			"list"
		)}In <strong>Utilisation Items List</strong>, add a row per expense line with the <strong>Total Amount</strong> spent. <strong>Total Utilisation</strong> is the sum.</li>
        <li>${icon(
			"landmark"
		)}Enter the <strong>Bank + Cash Balance as at end of month reported</strong> and any <strong>Interest from Bank</strong>. The Dashboard compares this balance with what should be left (disbursed minus utilised).</li>
        <li>${icon(
			"square-check"
		)}Tick <strong>Declaration</strong> to confirm the figures are correct, then <strong>Save</strong>.</li>
      </ul>

      <h3>Using Excel instead</h3>
      <p>With many expense lines it is quicker to use <em>Utilisation Import Template</em>: pick the budget and month, download the file with every line already listed, fill in the amounts and balances, and upload it with <em>Data Import</em>.</p>

      <h3>Good to know</h3>
      <ul>
        <li>${icon(
			"lock"
		)}Once the budget is <strong>Closed</strong>, partners can no longer edit its reports.</li>
        <li>${icon(
			"triangle-alert"
		)}File one report per budget per month. To correct a figure, open and edit the existing report rather than filing a second one.</li>
      </ul>
    `,
	},
	{
		id: "creche-disbursement",
		group: "Records",
		route: "creche-disbursement",
		title: "Creche Disbursement",
		icon: "send",
		summary: "Money released to a partner against a budget.",
		image: disbursementFormImage,
		html: `
      <p>A <strong>Creche Disbursement</strong> record (IDs like <strong>CDST-0003</strong>) holds the payments released to a partner for one budget. Partners see these amounts as <strong>Received</strong> on the Dashboard.</p>

      <h3>Recording a disbursement</h3>
      <ul>
        <li>${icon(
			"tag"
		)}Choose the <strong>Budget reference ID</strong>. Grant, partner, state, block, district, financial year and budget status fill in from the budget.</li>
        <li>${icon(
			"plus"
		)}In the <strong>Disbursement</strong> table, click <strong>Add Row</strong> for each payment and enter the <strong>Date of Disbursement</strong> (today by default) and the <strong>Disbursed Amount</strong>.</li>
        <li>${icon(
			"calculator"
		)}<strong>Total Disbursement</strong> is the sum of the rows, and <strong>Balence budget</strong> is what is still to be released.</li>
        <li>${icon("save")}Click <strong>Save</strong>.</li>
      </ul>
      <p>Keep adding rows to the same record as further payments are made, so each budget has one disbursement history. The date of each row decides which month it counts in on the Dashboard.</p>
    `,
	},
	{
		id: "caregiver-salary",
		group: "Records",
		route: "caregiver-salary",
		title: "Caregiver Salary and Benefits",
		icon: "dollar-sign",
		summary: "Caregiver pay ranges and benefits per partner.",
		image: caregiverFormImage,
		html: `
      <p><strong>Creche Caregiver Salary and Benefits</strong> (IDs like <strong>CCSB-0005</strong>) records how a partner pays its caregivers. Find it in the menu under the module of the same name.</p>

      <h3>Filling it in</h3>
      <ul>
        <li>${icon("briefcase")}<strong>Partner ID</strong> - the partner; its name fills in.</li>
        <li>${icon(
			"map-pin"
		)}<strong>Block</strong>, <strong>District</strong>, <strong>State</strong> and <strong>Creche Rural/Urban</strong>.</li>
        <li>${icon(
			"users"
		)}<strong>Total No. of Current Caregivers</strong>, and the <strong>Minimum</strong>, <strong>Maximum</strong> and <strong>Average</strong> salary of caregivers.</li>
      </ul>

      <h3>Deductions and benefits</h3>
      <p>Under <strong>Deductions if any from the salary/honorarium</strong>, answer Yes or No for <strong>PF</strong>, <strong>ESI</strong>, <strong>Health Insurance</strong>, <strong>Life Accidental Insurance</strong> and <strong>TDS</strong>. Answering Yes shows extra fields for the details - the employer and employee contribution percentages for PF and ESI, or the annual premium for insurance.</p>

      <h3>Exporting to Excel</h3>
      <p>The list has an <strong>Export Excel</strong> button. Choose <strong>All Records</strong> or <strong>Submitted Only</strong> and click <strong>Export</strong> to download the records as a spreadsheet.</p>
    `,
	},
	{
		id: "creche-partners",
		group: "Records",
		route: "creche-partners",
		title: "Creche Partners",
		icon: "briefcase",
		summary: "The partner organisations budgets are given to.",
		image: partnersFormImage,
		html: `
      <p><strong>Creche Partners</strong> (IDs like <strong>CRP-00002</strong>) is the list of partner organisations. Every budget, disbursement, utilisation report and caregiver salary record points to one of them.</p>

      <h3>Adding a partner</h3>
      <p>Click <strong>New</strong>, type the <strong>Partner Name</strong> and click <strong>Save</strong>. You can also add a partner straight from a budget form: type in the <strong>Partner ID</strong> field and choose <strong>Create New</strong>.</p>

      <h3>A partner's budgets</h3>
      <p>Open a partner to see <strong>Connections</strong>: every <strong>Creche Budget</strong> for that partner, with a count. Click one to open it, or <strong>Add</strong> to start a new budget for the partner.</p>
      <p>Partners themselves can view their own record here but not change it.</p>
    `,
	},
	{
		id: "budget-utilisation-report",
		group: "Reports",
		route: "budget-utilisation-report",
		title: "Budget Utilisation Report",
		icon: "clipboard-list",
		summary: "Budget, disbursement and utilisation side by side, exportable to Excel.",
		image: reportImage,
		html: `
      <p>The <strong>Budget Utilisation Report</strong> puts every budget's approved amount, disbursements, utilisation and bank balance in one table, grouped the way you choose. It is for finance staff.</p>

      <h3>Grouping</h3>
      <p>The buttons at the top left choose how rows are grouped: <strong>Partner Wise</strong> (the default), <strong>Budget Wise</strong>, <strong>State</strong>, <strong>District</strong> or <strong>Block</strong>. Group rows are shaded; click the arrow on one to fold it open or closed. A <strong>Grand Total</strong> row closes the table.</p>
      ${shot(reportBudgetWiseImage, "The report grouped Budget Wise")}

      <h3>Filters</h3>
      <ul>
        <li>${icon(
			"list-filter"
		)}<strong>Partner</strong>, <strong>Budget Reference</strong>, <strong>Grant ID</strong>, <strong>State</strong>, <strong>District</strong>, <strong>Block</strong>, <strong>Financial Year</strong> and <strong>Month</strong> - each can take several values. Choosing a partner narrows the other lists to that partner.</li>
        <li>${icon(
			"calendar"
		)}<strong>Start Date</strong> and <strong>End Date</strong> limit the period. With a period set, budgets with nothing in it are left out.</li>
        <li>${icon(
			"refresh-cw"
		)}The report updates by itself a moment after each change. <strong>Clear all</strong> removes every filter; <strong>Refresh</strong> reloads.</li>
      </ul>

      <h3>Reading the columns</h3>
      <ul>
        <li>${icon(
			"info"
		)}Budget details: Partner ID, State, Budget Approval FY, No of Creches, Start and End Date, Grant ID.</li>
        <li>${icon(
			"wallet"
		)}<strong>Approved Budget</strong>, <strong>Utilisation</strong> and <strong>Disbursed Amount</strong>.</li>
        <li>${icon(
			"landmark"
		)}<strong>Unutilized Disbursement</strong> (disbursed minus utilised), <strong>Reported Bank Balance</strong>, and the difference between the two.</li>
        <li>${icon(
			"percent"
		)}<strong>Budget vs Utilized %</strong> and <strong>Disbursed vs Utilized %</strong>.</li>
      </ul>
      <p>Turn on <strong>Show full numbers</strong> for exact amounts instead of ₹ Cr / ₹ L.</p>

      <h3>Exporting</h3>
      <p>Click <strong>Export</strong> to download the report, with your current grouping and filters, as an Excel file.</p>
    `,
	},
	{
		id: "budget-import-template",
		group: "Data import",
		route: "budget-import-template",
		title: "Budget Import Template",
		icon: "file-spreadsheet",
		summary: "Generate a ready-to-fill Excel file for a new budget.",
		image: budgetTemplateImage,
		html: `
      <p>This page builds an Excel file for a new budget with the partner details filled in and every expense line already listed, so you only add the amounts. You then upload it with <em>Data Import</em>.</p>

      <h3>Step 1 - Enter the budget details</h3>
      <p>Fill in <strong>Budget Reference Name</strong>, <strong>Partner Name</strong>, <strong>State</strong>, <strong>No. of Crèches</strong>, <strong>Financial Year</strong>, <strong>Date of Approval</strong>, <strong>Start Date</strong> and <strong>End Date</strong>. The <strong>Partner &amp; Budget Details</strong> card repeats what you entered, and <strong>Budget Items Lines</strong> previews every expense line the file will contain.</p>

      <h3>Step 2 - Generate and check</h3>
      <ul>
        <li>${icon(
			"download"
		)}Click <strong>Generate Import Template</strong>. A missing required field, or a Start Date after the End Date, is reported before anything downloads.</li>
        <li>${icon(
			"square-check"
		)}In <strong>Check Basic Details</strong>, review the values, tick the declaration that they are correct, and click <strong>Confirm &amp; Download</strong>.</li>
      </ul>

      <h3>Step 3 - Fill in the file</h3>
      <p>The file has one sheet, <strong>Creche Budget</strong>, with one row per expense line. Enter <strong>Year 1</strong>, <strong>Year 2</strong> and <strong>Year 3</strong> for each line. <strong>Total Amount</strong> (green) and <strong>Total budget</strong> (yellow) are formulas that add up by themselves. Don't rename columns, and leave the hidden columns alone - they link each row to the right partner and expense line.</p>

      <h3>Step 4 - Upload it</h3>
      <p>Go to <em>Data Import</em>, choose <strong>Creche Budget</strong> and <strong>Insert New Records</strong>, and attach the file.</p>
    `,
	},
	{
		id: "utilisation-import-template",
		group: "Data import",
		route: "utilisation-import-template",
		title: "Utilisation Import Template",
		icon: "file-spreadsheet",
		summary: "Generate a ready-to-fill Excel file for a monthly utilisation report.",
		image: utilisationTemplateImage,
		html: `
      <p>This page builds the Excel file for one month's utilisation report on an existing budget, with every expense line listed. Fill in the amounts and upload it with <em>Data Import</em>.</p>

      <h3>Step 1 - Pick the budget and month</h3>
      <ul>
        <li>${icon(
			"tag"
		)}Choose the <strong>Budget Reference Name</strong>. Only budgets you can see are listed. Partner, grant, state, creches, block and district fill in by themselves.</li>
        <li>${icon(
			"calendar"
		)}Check <strong>Financial Year</strong> and <strong>Month</strong> - they start at the current month; change them to the month you are reporting.</li>
      </ul>

      <h3>Step 2 - Generate and check</h3>
      <p>Click <strong>Generate Import Template</strong>, check the values in <strong>Check Basic Details</strong>, tick the declaration and click <strong>Confirm &amp; Download</strong>.</p>

      <h3>Step 3 - Fill in the file</h3>
      <p>On the <strong>Creche Utilisation</strong> sheet, enter the <strong>Total Amount</strong> spent on each line (lines with no spending can stay 0). <strong>Total Utilisation</strong> adds up by itself. Fill in <strong>Bank + Cash Balance as at end of month reported</strong> and <strong>Interest from Bank</strong>. Leave the hidden columns and column names as they are.</p>

      <h3>Step 4 - Upload it</h3>
      <p>Go to <em>Data Import</em>, choose <strong>Creche utilisation</strong> and <strong>Insert New Records</strong>, and attach the file.</p>
    `,
	},
	{
		id: "data-import",
		group: "Data import",
		route: "data-import",
		title: "Data Import",
		icon: "arrow-up-to-line",
		summary: "Upload a filled-in Excel or CSV file.",
		image: dataImportNewImage,
		html: `
      <p><strong>Data Import</strong> (in the menu as <strong>Upload the Utilization</strong>, under <strong>Tools</strong>) brings the rows of an Excel or CSV file into the app as records. The list shows your past imports; click <strong>New</strong> to start one.</p>
      ${shot(dataImportListImage, "Past imports")}

      <h3>Step 1 - What are you importing?</h3>
      <ul>
        <li>${icon(
			"database"
		)}<strong>Document type</strong> - for example <strong>Creche utilisation</strong> or <strong>Creche Budget</strong>.</li>
        <li>${icon(
			"git-branch"
		)}<strong>Import type</strong> - <strong>Insert New Records</strong> adds the rows in your file; <strong>Update Existing Records</strong> changes the records whose ID matches a row.</li>
        <li>${icon("arrow-right")}Click <strong>Continue</strong>.</li>
      </ul>

      <h3>Step 2 - Get a template and attach your file</h3>
      <p>If you made your file on an Import Template page, just attach it. Otherwise choose the template's <strong>Columns</strong> (Mandatory fields or All fields), <strong>Contents</strong> (Blank template or Existing records, useful for updates) and <strong>Format</strong> (Excel or CSV), and click <strong>Download template</strong>. Then attach your file (.xlsx, .xls or .csv).</p>

      <h3>Step 3 - Preview</h3>
      <p>The app reads the file and shows its rows, with each column marked with the field it will fill (or <strong>Not imported</strong>). Problems are listed as <strong>Row N: ...</strong> or <strong>Column X: ...</strong>. Fix them in your file and attach it again, or click <strong>Reload</strong>. When it says <strong>No issues found</strong>, you are ready.</p>

      <h3>Step 4 - Import</h3>
      <ul>
        <li>${icon(
			"play"
		)}Click <strong>Start import</strong>. Progress shows rows processed, succeeded and failed; <strong>Stop import</strong> halts it.</li>
        <li>${icon(
			"list"
		)}The <strong>Result</strong> log lists every row with its status, the record it created and any message. Filter it by <strong>Failed</strong> to see what went wrong.</li>
        <li>${icon(
			"download"
		)}If some rows failed, <strong>Export rows with errors</strong> gives you a file of just those rows to fix and import again.</li>
      </ul>
    `,
	},
	{
		id: "help-support",
		group: "Help",
		title: "Help & Support",
		icon: "life-buoy",
		summary: "Raise or check a support ticket, and see your notifications.",
		html: `
      <p>Clicking <strong>Help Desk</strong> at the top of the sidebar (or under <strong>Support</strong> in the phone menu) takes you straight to the Foundation's centralized Helpdesk portal in a new browser tab - it's not a page inside this app. The Helpdesk is for anything that can't be resolved at the user-admin level: whenever a technical or project-related issue needs escalation, this is where it goes. You're already mapped to your relevant project(s) on the portal, so you should be able to log in and see them right away.</p>

      <h3>Logging in</h3>
      <ul>
        <li>${icon("user")}<strong>Username</strong> is your registered/official email ID.</li>
        <li>${icon(
			"key-round"
		)}<strong>Password</strong> - if you don't have one yet (or forget it), click <strong>Forgot Password</strong> on the login page to set/reset it.</li>
        <li>${icon(
			"mail"
		)}Trouble logging in? Email <strong>tech4socialsector@azimpremjifoundation.org</strong> and they'll sort it out.</li>
      </ul>

      <h3>Raising a ticket</h3>
      <p>After logging in you land on <strong>Tickets</strong> (your tickets so far). The sidebar also has a <strong>Knowledge Base</strong> of ready answers to common questions - worth a quick look first.</p>
      <ul>
        <li>${icon(
			"plus"
		)}<strong>1.</strong> Click <strong>New Ticket</strong>. The form opens with <strong>Project Name</strong>, <strong>Priority</strong>, <strong>Ticket Categories</strong> and <strong>Subject</strong>; fields marked with a red <strong>*</strong> are required.</li>
      </ul>
      ${shot(
			helpdeskNewTicketImage,
			"The Helpdesk New Ticket form: Project Name, Priority and Ticket Categories dropdowns and a Subject box"
		)}
      <ul>
        <li>${icon(
			"folder"
		)}<strong>2.</strong> <strong>Project Name</strong> - open the list and pick the creche finance project for anything about this app. Type in the Search box to find it quickly; only the projects you're mapped to are listed.</li>
      </ul>
      ${shot(
			helpdeskProjectImage,
			"The Project Name dropdown open with a Search box and a list of projects"
		)}
      <ul>
        <li>${icon(
			"users"
		)}<strong>3.</strong> <strong>Team</strong> - appears once you've picked a project. Choose the team listed for it.</li>
        <li>${icon(
			"arrow-up-down"
		)}<strong>4.</strong> <strong>Priority</strong> - <strong>Low</strong>, <strong>Medium</strong>, <strong>High</strong> or <strong>Urgent</strong>. Keep Urgent for something that stops your work completely (for example, partners cannot file their utilisation reports before the 5th).</li>
      </ul>
      ${shot(
			helpdeskPriorityImage,
			"The Priority dropdown open showing High, Low, Medium and Urgent"
		)}
      <ul>
        <li>${icon(
			"list"
		)}<strong>5.</strong> <strong>Ticket Categories</strong> - what the ticket is about: <strong>APP</strong> (access, login or the app in general), <strong>Dashboard</strong> or <strong>Reports</strong> (a figure or a report page).</li>
        <li>${icon(
			"list-filter"
		)}<strong>6.</strong> <strong>Ticket Type</strong> - appears after the category; pick the closest match.</li>
      </ul>
      ${shot(
			helpdeskCategoriesImage,
			"The Ticket Categories dropdown open showing APP, Dashboard and Reports"
		)}
      <ul>
        <li>${icon(
			"type"
		)}<strong>7.</strong> <strong>Subject</strong> - one short line, e.g. "Need access to the app" or "Utilisation for BGD-0007 looks wrong on the Dashboard". As you type, the Helpdesk searches the Knowledge Base and shows matching answers below it; if one solves the problem, you don't need to raise the ticket.</li>
        <li>${icon(
			"file-text"
		)}<strong>8.</strong> <strong>Description</strong> - write the details in the box at the bottom: what you were doing, which page, which record (its ID helps - click it on the form to copy it), the period, what you expected and what you saw. For an access request, list each person's email and mobile number. Use the paperclip to attach a screenshot or file.</li>
        <li>${icon(
			"send"
		)}<strong>9.</strong> Click <strong>Submit</strong> to raise the ticket (or <strong>Discard</strong> to throw the draft away).</li>
      </ul>
      ${shot(
			helpdeskTicketFilledImage,
			"A filled-in ticket: Project Name, Team, Priority, Ticket Categories and Ticket Type set, the Subject 'Need access to the app', the Knowledge Base answer area, and the description with Discard and Submit buttons"
		)}
      <p>The example above is filled in for a different project - for this app, choose the creche finance project.</p>

      <h3>What happens next</h3>
      <ul>
        <li>${icon(
			"mail-check"
		)}The moment a ticket is saved, both you (the requestor) and the person it's assigned to get an email notification right away.</li>
        <li>${icon(
			"bell"
		)}You'll keep getting email updates every time its status changes - In Progress, Resolved, Closed, and so on.</li>
        <li>${icon(
			"eye"
		)}You can also log back into the portal any time to check a ticket's live status yourself, instead of waiting on email.</li>
      </ul>
      <p>Questions about access or the setup itself also go to <strong>tech4socialsector@azimpremjifoundation.org</strong>.</p>

      <h3>Notifications</h3>
      <p><strong>Notifications</strong>, just below Help Desk, lists messages sent to you by the app, such as alerts about records you are involved with. It opens in the Desk view; use your browser's back button to return.</p>

      <h3>This guide</h3>
      <p>You can come back to this guide at any time from <strong>User Guide</strong> under Support in the sidebar or the phone menu, or by searching for it.</p>
    `,
	},
];
