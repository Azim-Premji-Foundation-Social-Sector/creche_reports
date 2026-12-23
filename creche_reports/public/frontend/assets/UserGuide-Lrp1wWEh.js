import{M as j,w as G,S as W,ab as H,m as F,n as U,I as z,L as q,o as a,p as s,k as l,F as p,l as T,v as m,z as x,x as I,q as M,D as K,V,j as P,C as f,$ as Z,a9 as J}from"./index-B3h7StKi.js";import{d as X,s as y}from"./Skeleton-9llQ0v_Y.js";import{O as Q,i as S}from"./useApiV2-DHofFh46.js";import{_ as ee}from"./SkeletonList-EnWTZtR4.js";const te="/assets/creche_reports/frontend/assets/login-_Om-NWbY.webp",oe="/assets/creche_reports/frontend/assets/login-forgot-D19M6FcN.webp",se="/assets/creche_reports/frontend/assets/dashboard-BXFtYHZR.webp",re="/assets/creche_reports/frontend/assets/dashboard-facet-CHtZ79WY.webp",ne="/assets/creche_reports/frontend/assets/dashboard-metric-vSPliYv2.webp",ae="/assets/creche_reports/frontend/assets/dashboard-cash-CSBmsMpV.webp",ie="/assets/creche_reports/frontend/assets/dashboard-pending-KTYlNC2p.webp",le="/assets/creche_reports/frontend/assets/sidebar-open-CgtiwsnU.webp",de="/assets/creche_reports/frontend/assets/profile-menu-rcGSchkq.webp",ge="/assets/creche_reports/frontend/assets/search-DkW9xtRr.webp",he="/assets/creche_reports/frontend/assets/flow-CKugsWuV.webp",ce="/assets/creche_reports/frontend/assets/mobile-dashboard-B3Z-_WXm.webp",ue="/assets/creche_reports/frontend/assets/mobile-menu-Gs3Z8kua.webp",pe="/assets/creche_reports/frontend/assets/list-filter-DdEY5ABZ.webp",me="/assets/creche_reports/frontend/assets/list-columns-B-dkYEIW.webp",fe="/assets/creche_reports/frontend/assets/budget-list-D9karAUn.webp",be="/assets/creche_reports/frontend/assets/budget-form-3s2zy-AS.webp",we="/assets/creche_reports/frontend/assets/utilisation-list-IHJy-4w5.webp",ye="/assets/creche_reports/frontend/assets/utilisation-form-BPDfyJk3.webp",ke="/assets/creche_reports/frontend/assets/disbursement-form-C3-E0GL_.webp",ve="/assets/creche_reports/frontend/assets/caregiver-form-pwgTAzSn.webp",xe="/assets/creche_reports/frontend/assets/partners-form-BaxpJOxE.webp",Ce="/assets/creche_reports/frontend/assets/report-Dzb62CLl.webp",$e="/assets/creche_reports/frontend/assets/report-budget-wise-D8KfOFNn.webp",De="/assets/creche_reports/frontend/assets/budget-template-DxCGeue6.webp",Te="/assets/creche_reports/frontend/assets/utilisation-template-C93xsY9m.webp",Ie="/assets/creche_reports/frontend/assets/data-import-list-ipQGZuZJ.webp",Se="/assets/creche_reports/frontend/assets/data-import-new-BJjApx_J.webp",Be="/assets/creche_reports/frontend/assets/helpdesk-new-ticket-DkXFbuO5.webp",_e="/assets/creche_reports/frontend/assets/helpdesk-project-B3xh0cux.webp",Ae="/assets/creche_reports/frontend/assets/helpdesk-priority-BqMrlN1Q.webp",Fe="/assets/creche_reports/frontend/assets/helpdesk-categories-B66ccFym.webp",Ue="/assets/creche_reports/frontend/assets/helpdesk-ticket-filled-bCYZdya-.webp";function e(k){const w=Q[k];return w?`<svg class="guide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${w.map(([$,B])=>{const _=Object.entries(B).map(([g,A])=>`${g}="${A}"`).join(" ");return`<${$} ${_}/>`}).join("")}</svg>`:""}function n(k,w,C=!1){return`<img src="${k}" alt="${w}" class="guide-inline-image${C?" guide-inline-image-narrow":""}" loading="lazy" />`}const Y=["Getting started","Dashboard","Records","Reports","Data import","Help"],Pe=[{id:"about",group:"Getting started",title:"Creche Finance MIS",icon:"book-open",summary:"What this app is and who it's for.",html:`
      <p><strong>Creche Finance MIS</strong> is the Azim Premji Foundation's app for tracking money given to creche partners: the budget approved for each partner, the amounts disbursed to them, and what they report as spent (utilised) every month. Everyone - the finance team and the partners themselves - works from the same records, so there is one correct set of numbers instead of separate spreadsheets.</p>

      <h3>What you can do here</h3>
      <ul>
        <li>${e("layout-dashboard")}<strong>See the big picture</strong> - the Dashboard shows approved, disbursed and utilised amounts, reports that are late, and where the money goes on a map of India, for any date range and filter.</li>
        <li>${e("indian-rupee")}<strong>Keep budgets</strong> - each Creche Budget records a partner's grant, its creches, dates and the amount approved for every expense line.</li>
        <li>${e("send")}<strong>Record disbursements</strong> - every payment released to a partner against a budget.</li>
        <li>${e("chart-pie")}<strong>Report utilisation</strong> - partners file a monthly utilisation report: what was spent per expense line, and the bank and cash balance at month end.</li>
        <li>${e("dollar-sign")}<strong>Track caregiver pay</strong> - salary ranges and benefits (PF, ESI, insurance, TDS) for each partner's caregivers.</li>
        <li>${e("clipboard-list")}<strong>Run reports</strong> - the Budget Utilisation Report compares budget, disbursement and utilisation by partner, budget, state, district or block, and exports to Excel.</li>
        <li>${e("upload")}<strong>Bring data in from Excel</strong> - download a ready-made template, fill it in, and upload it, instead of typing every line by hand.</li>
      </ul>

      <h3>How the numbers fit together</h3>
      <ul>
        <li>${e("wallet")}<strong>Approved</strong> - the total of a budget's expense lines. Each year's amount is spread evenly over that year's 12 months (Year 1 over the first 12 months from the start date, Year 2 over the next 12, and so on), stopping at the end date.</li>
        <li>${e("send")}<strong>Disbursed</strong> (partners see <strong>Received</strong>) - the money actually released to the partner.</li>
        <li>${e("chart-pie")}<strong>Utilised</strong> - what the partner reported as spent in their monthly utilisation reports.</li>
        <li>${e("landmark")}<strong>Bank balance</strong> - disbursed minus utilised is what <em>should</em> be in the partner's account; the utilisation report also says what <em>is</em> there, and the app shows the gap.</li>
      </ul>
      <p>A month's utilisation report is due on the <strong>5th of the following month</strong> (an administrator can change the day under Master Data &amp; Settings &gt; Utilisation Reminders). A month with no report after that date counts as late.</p>

      <h3>Who it's for</h3>
      <p>What you see depends on your role - nothing to set up yourself:</p>
      <ul>
        <li>${e("shield")}<strong>Finance staff</strong> (Creche Finance Head, SPOCS, PFO) run the Budget Utilisation Report and import budgets and utilisation. The Finance Head sees every partner; SPOCS and PFO see the partners, budgets or places their access is set up for (all of them if none is set).</li>
        <li>${e("shield")}<strong>Creche partners</strong> (the Creche Partner role) see only their own budgets. They file utilisation reports and can view their budgets and disbursements. Once a budget is <strong>Closed</strong>, a partner can still view it but can no longer change it or anything filed under it.</li>
      </ul>
      <p>So two people can open the same page and see different records, or one may not see a menu item at all. That is the app working as intended. This guide also only lists the pages your own role can open.</p>

      <h3>How this guide is organized</h3>
      <p>Each topic covers one page of the app, in roughly the order you would use them: signing in and finding your way around first, then the Dashboard, the records, reports and imports. Use <strong>On this page</strong> to jump within a topic, and the arrows at the bottom (or the <strong>Left/Right arrow keys</strong>) to move between topics.</p>
    `},{id:"login",group:"Getting started",title:"Login",icon:"log-in",summary:"Signing in and resetting a forgotten password.",image:te,html:`
      <p>This is the first screen you see: the Foundation's logo and the app's name, <strong>Welcome back</strong>, and the sign-in form in a card in the middle of the screen. The same page is used on a computer and on a phone.</p>

      <h3>Signing in</h3>
      <ul>
        <li>${e("mail")}Type your <strong>Email</strong> - the address your account was created with.</li>
        <li>${e("lock")}Type your <strong>Password</strong>. The eye button inside the field shows or hides what you typed.</li>
        <li>${e("log-in")}Click <strong>Sign In</strong>. You land on the Dashboard - or, if you opened a link to a particular page before signing in, on that page.</li>
        <li>${e("triangle-alert")}If the details are wrong, the form shakes and the reason appears just above the button. Spaces before or after what you type are ignored, so check Caps Lock first.</li>
      </ul>

      <h3>Signing in with another account provider</h3>
      <p>If your organisation has set one up, a <strong>Sign in with ...</strong> button appears below <strong>Sign In</strong>, after the word <strong>or</strong>. Click it to sign in on the provider's own page; you come back to the app afterwards. If you don't see the button, use your email and password.</p>

      <h3>Forgot your password?</h3>
      <p>Click <strong>Forgot password?</strong> under the password field. The <strong>Reset Password</strong> box opens with the email you already typed; check it and click <strong>Send reset link</strong>. If the address is registered, an email with a link to choose a new password is on its way.</p>
      ${n(oe,"The Reset Password box")}

      <h3>Staying signed in</h3>
      <p>If your session ends (for example after a long time away), the app sends you back to this screen. Sign in again and carry on. To sign out yourself, use <strong>Log out</strong> in the account menu - see <em>Finding your way around</em>.</p>
    `},{id:"navigation",group:"Getting started",title:"Finding your way around",icon:"panel-left",summary:"The top bar, the sidebar, the account menu and the phone layout.",image:le,html:`
      <h3>The top bar</h3>
      <ul>
        <li>${e("house")}<strong>Logo and breadcrumbs</strong> - the logo goes back to the Dashboard. The trail next to it starts with a house (the Dashboard) and shows where you are (module › list › record); click any step to go back to it.</li>
        <li>${e("search")}<strong>Search</strong> - finds pages and records. Shortcut <strong>Ctrl+K</strong> (<strong>⌘K</strong> on a Mac). See <em>Search</em>.</li>
        <li>${e("sparkles")}<strong>Ask Flow</strong> - the AI assistant, for questions about your data (shown only if Flow is turned on for you). See <em>Ask Flow</em>.</li>
        <li>${e("sun")}<strong>Theme</strong> - switches between the light and dark look. Your choice is remembered on this device.</li>
        <li>${e("circle-user-round")}<strong>Your picture</strong> (or initial) - opens the account menu.</li>
      </ul>

      <h3>The sidebar</h3>
      <p>The sidebar on the left lists every page you can open. It starts as a narrow strip of icons. Rest the mouse on the strip and it opens with the page names, then folds back when the mouse leaves it. Clicking a module's icon on the strip opens the sidebar with that module unfolded.</p>
      <p>The small button in the sidebar's bottom-right corner keeps it open or folds it back. Hover over the button to see what it will do:</p>
      <ul>
        <li>${e("panel-left-open")}<strong>Expand sidebar</strong> - on the narrow strip, opens the sidebar and keeps it open.</li>
        <li>${e("pin")}<strong>Keep sidebar open</strong> - shown while the sidebar is open only because the mouse is on it; click it to stop it folding back when the mouse leaves.</li>
        <li>${e("panel-left-close")}<strong>Collapse sidebar</strong> - folds it back to the strip. Clicking anywhere on the page does the same.</li>
      </ul>
      <p>The sidebar always starts as the narrow strip when you open or reload the app.</p>
      <ul>
        <li>${e("life-buoy")}At the top, always in view while the list scrolls: <strong>Help Desk</strong> (when your organisation has one set up; it opens in a new tab), <strong>User Guide</strong> and <strong>Notifications</strong>.</li>
        <li>${e("folder")}<strong>Modules</strong> such as <strong>Home</strong> or <strong>Tools</strong> fold open to show their pages. A dot next to a closed module means the page you are on is inside it.</li>
        <li>${e("move-horizontal")}Drag the sidebar's right edge to make it wider or narrower; double-click the edge to reset it.</li>
      </ul>
      <p>The menu is set up by your administrator, and pages your role cannot open are not shown.</p>

      <h3>The account menu</h3>
      ${n(de,"The account menu")}
      <p>The top row shows who is signed in: your picture, name and email.</p>
      <ul>
        <li>${e("user-round")}<strong>My profile</strong> - your user details (name, picture, email), in the Desk view.</li>
        <li>${e("key-round")}<strong>Change password</strong> - asks for your current password, then the new one.</li>
        <li>${e("layout-grid")}<strong>Switch to Desk</strong> - the full Frappe back office, for administrators.</li>
        <li>${e("log-out")}<strong>Log out</strong> - signs you out on this device.</li>
      </ul>

      <h3>On a phone</h3>
      <p>On a phone, a floating bar at the bottom of the screen replaces the sidebar. Its buttons are <strong>Menu</strong>, <strong>Search</strong>, <strong>Flow</strong> (if Flow is turned on for you), <strong>Home</strong> (the Dashboard) and your <strong>picture</strong>. Menu opens a sheet with every page and Support (Help Desk, User Guide, Notifications); your picture opens your account options, <strong>Reload page</strong> and Log out. Swipe a sheet down to close it. There are no Back buttons inside the app; use your phone's own back gesture or button.</p>
      <div class="guide-shot-row">
        ${n(ce,"The Dashboard on a phone",!0)}
        ${n(ue,"The Menu sheet on a phone",!0)}
      </div>
    `},{id:"search",group:"Getting started",title:"Search",icon:"search",summary:"Jump to any page or record from one box.",image:ge,html:`
      <p>Search opens one box that finds both pages and records, so you can get anywhere without going through the menu.</p>

      <h3>Opening it</h3>
      <ul>
        <li>${e("keyboard")}Press <strong>Ctrl+K</strong> (<strong>⌘K</strong> on a Mac) on any page.</li>
        <li>${e("search")}Or click the magnifier in the top bar, or the <strong>Search</strong> tab on a phone.</li>
      </ul>

      <h3>What it finds</h3>
      <ul>
        <li>${e("file-text")}<strong>Pages</strong> - every page in your menu, plus this User Guide, listed before you type and narrowed down as you type.</li>
        <li>${e("database")}<strong>Records</strong> - budgets, utilisation reports, disbursements, caregiver salary records and partners whose details match what you typed (up to 10). You only ever see records you are allowed to open.</li>
      </ul>
      <p>Use the <strong>Up/Down arrow keys</strong> and <strong>Enter</strong> to open a result, or click it. <strong>Esc</strong> closes the box.</p>
    `},{id:"ask-flow",group:"Getting started",title:"Ask Flow",icon:"sparkles",summary:"Ask questions about budgets and utilisation in plain language.",image:he,html:`
      <p><strong>Flow</strong> is an AI assistant you can ask about your data in plain language - for example "Which partners are late with their utilisation reports?" or "How much has been disbursed this financial year?".</p>

      <h3>Opening it</h3>
      <ul>
        <li>${e("sparkles")}Click <strong>Ask Flow</strong> in the top bar, or the Flow tab on a phone.</li>
        <li>${e("keyboard")}Or press <strong>Ctrl+I</strong> (<strong>⌘I</strong> on a Mac). The same keys close it.</li>
      </ul>
      <p>The panel slides in over the right side of the page, below the top bar; the page itself stays where it is. Drag the panel's left edge to make it wider or narrower. Click anywhere outside the panel to close it. On a phone, Flow fills the whole screen.</p>

      <h3>Choosing the right assistant</h3>
      <p>Pick <strong>Creche Reader</strong> in the panel. It is built for this app and can only <strong>read</strong> - it cannot create, change or delete anything. Other assistants in the list may be able to make changes, so use them only if you mean to. If Creche Reader is not in the list, ask your administrator to turn it on.</p>

      <h3>What it can see</h3>
      <ul>
        <li>${e("shield")}Flow reads data <strong>as you</strong>: it sees exactly the records you can see, and nothing more. A partner's questions only cover that partner's own budgets.</li>
        <li>${e("table")}Answers come as short text and small tables - ask for "a table by month", for example. Flow does not draw charts.</li>
        <li>${e("triangle-alert")}Check important figures against the Dashboard or the report before you share them.</li>
      </ul>
    `},{id:"dashboard",group:"Dashboard",route:"dashboard",title:"Dashboard",icon:"layout-dashboard",summary:"Approved, disbursed and utilised - by period, place and partner.",image:se,html:`
      <p>The Dashboard is the first page after you sign in. It adds up every budget you can see for the dates and filters you choose. Partners see the same page for their own budgets, with <strong>Received</strong> in place of Disbursed (and <strong>Yet to receive</strong> in place of Yet to disburse), and a banner when a utilisation report is late or due soon, with a <strong>Submit utilisation</strong> button.</p>

      <h3>Choosing dates and filters</h3>
      <p>The row of fields at the top sets what the whole page counts. From a tablet width up it stays at the top of the screen while you scroll; on a phone it is one row you scroll sideways, with the buttons below it.</p>
      <ul>
        <li>${e("calendar")}<strong>Start</strong> and <strong>End</strong> - the period. With Start blank (it shows <strong>All</strong>) the page starts at the first month of the earliest budget; End defaults to the end of this month. A period can be up to 10 years.</li>
        <li>${e("list-filter")}<strong>Budget status</strong>, <strong>Partners</strong>, <strong>Budget references</strong>, <strong>Grant IDs</strong>, <strong>States</strong>, <strong>Districts</strong>, <strong>Blocks</strong> - click one to pick values. <strong>Budget status starts at Active</strong>, so the page counts active budgets unless you change it. Each value shows its approved budget under your other filters; the ones you picked come first, then the largest (Budget status keeps its own order). Districts, blocks, budget references and grant IDs are grouped under their state, district or partner. Values your other filters leave empty are hidden (greyed out while you search). Under the search box, <strong>Select all</strong> (<strong>Select all matching</strong> while searching) and <strong>Clear</strong> act on the listed values; <strong>Done</strong> closes the list. The field then shows your choice (or how many you chose) with an <strong>x</strong> to remove it.</li>
        <li>${e("eraser")}<strong>Clear filters</strong> puts every filter back to its starting point (Budget status back to Active) and clears the Start and End dates. It is greyed out while nothing has changed. If your filters leave nothing, the page says so and offers <strong>Clear all filters</strong>.</li>
        <li>${e("link")}Your dates and filters are kept in the page address: reload or bookmark it, or send the link to a colleague, and the page opens the same way. Your browser's <strong>Back</strong> button undoes the last change (everything picked in one filter list counts as one change).</li>
        <li>${e("hash")}<strong>Full numbers</strong> shows exact rupee amounts instead of short forms like ₹1.2 Cr or ₹45 L.</li>
        <li>${e("refresh-cw")}The round arrow button reloads the latest figures.</li>
      </ul>
      ${n(re,"Picking partners in a filter")}

      <h3>Operational overview</h3>
      <p>Counts of <strong>Partners</strong>, <strong>Allocated budgets</strong>, <strong>Approved creches</strong>, <strong>Working states</strong>, <strong>Districts</strong> and <strong>Blocks</strong> for your current choices. Click a tile for the list behind it, with search and export (Partners and Allocated budgets also have <strong>Show full numbers</strong>). Working states, Districts and Blocks open a map you can drill into: click a state to see its districts, then a district to see its blocks, and <strong>Filter dashboard</strong> applies that place to the whole page.</p>

      <h3>Financial overview</h3>
      <ul>
        <li>${e("wallet")}<strong>Total budget</strong> - the full budget of the budgets in view, whatever the dates. It follows the Budget status filter (so, by default, active budgets); with no status chosen it leaves out Closed budgets.</li>
        <li>${e("wallet")}<strong>Up to current month</strong> - the approved budget for the chosen dates (by default, up to the end of this month).</li>
        <li>${e("send")}<strong>Disbursed</strong> - money released, with its share of Approved.</li>
        <li>${e("chart-pie")}<strong>Utilised</strong> - reported spending, with its share of what was disbursed: green from 85%, red above 100% (and the line under it says how much more than disbursed).</li>
        <li>${e("hourglass")}<strong>Yet to disburse</strong> - approved minus disbursed.</li>
        <li>${e("landmark")}<strong>Expected bank</strong> - disbursed minus utilised: what should still be with the partner. Red when it is below zero.</li>
        <li>${e("banknote")}<strong>Reported bank</strong> - the bank and cash balance partners reported, and the gap from the expected figure.</li>
      </ul>
      <p>Click any tile to see that figure broken down (<strong>Break down by</strong> budget, partner, state, month and more), together with the disbursements and utilisation reports behind it. Each entry links to its record.</p>
      ${n(ne,"Utilised broken down by budget reference")}

      <h3>Bank balance gap, 85%+ partners and pending utilisation</h3>
      <p>Above <strong>Month by month</strong> is one card with three figures. Partners see only the first.</p>
      <ul>
        <li>${e("landmark")}<strong>Bank balance gap</strong> - expected bank minus reported bank, red when the bank is below what is expected. The line under it says <em>Bank below expected</em>, <em>Bank above expected</em>, <em>Matches expected</em> or <em>No report in this period</em>. Click it for the breakdown.</li>
        <li>${e("percent")}<strong>Partners with 85%+ disbursement utilisation</strong> - how many partners have used at least 85% of what was disbursed to them in the period. Click it to see those partners.</li>
        <li>${e("clock")}<strong>Pending Utilization Submission</strong> - how many partners have a utilisation report still to file (red when there are any), and the month checked through. Only active budgets count, from their last disbursement up to the month before the End date.</li>
      </ul>
      <p>Click <strong>Pending Utilization Submission</strong> for the list: each partner and budget reference, how many months are pending, and the missing months with how many days overdue each is. <strong>Send Email</strong> opens a reminder email you can edit and send; <strong>Export Excel</strong> downloads the list. Automatic reminder emails (as many as you like, each with its own timing, subject and message) are set up by an administrator under <strong>Master Data &amp; Settings &gt; Utilisation Reminders</strong>.</p>
      ${n(ie,"The Pending Utilization Submission list")}

      <h3>States and Month by month</h3>
      <p><strong>States</strong> shades the map of India by Approved, Disbursed or Utilised (tabs above it). Hover over a state for its figures; click it to open that state's districts.</p>
      <p><strong>Month by month</strong> (with the period in its heading) starts as a <strong>List</strong> of each month, newest first, with Approved, Disbursed, Utilised, Cumulative utilised and Reports in. Click a row for that month's details. Switch to <strong>Cash position</strong> to see the budget, money released and money spent so far as lines - the shaded gap is green while money is still with partners and red when they have spent more than they received - or to <strong>Monthly</strong> for side-by-side columns per month. Click a month in either chart to open its details.</p>
      ${n(ae,"The Cash position chart")}

      <h3>Sorting</h3>
      <p>Every table on the Dashboard and in its popups sorts: click a column heading, and click again to reverse. On a phone, tables become cards with a <strong>Sort by</strong> field and a direction button.</p>

      <h3>Looking deeper</h3>
      <p>Any row in a popup can open its own details, broken down by budget, partner, place or month, including <strong>Line items</strong>: one table grouped by main head (click a head's row to fold it), with each expense line's sub head, then Approved, Utilised, Utilised of approved and Balance. <strong>Show months</strong> adds a column per month (the <strong>Utilised | Approved</strong> switch picks which figure), <strong>Show line items</strong> shows or hides the lines under each head, and <strong>Only over-utilised</strong> keeps just the lines that spent more than approved.</p>
    `},{id:"lists-and-forms",group:"Records",title:"Working with lists and forms",icon:"table",summary:"Searching, filtering, sorting, and saving records.",image:fe,html:`
      <p>Budgets, utilisation reports, disbursements, caregiver salary records and partners all use the same list and form pages, so what you learn here works everywhere.</p>

      <h3>Finding records in a list</h3>
      <ul>
        <li>${e("search")}<strong>Search by ID</strong> - type part of a record's ID, such as <strong>BGD-0007</strong>.</li>
        <li>${e("list-filter")}The fields next to it are quick filters for the most-used fields (on wider screens). For a linked field such as a partner or budget, pick a value from its dropdown; the <strong>x</strong> clears it.</li>
        <li>${e("funnel")}<strong>Filter</strong> - build your own conditions: <strong>Add a Filter</strong>, pick a field, a condition (Equals, Before, After, Like, In, ...) and a value, then <strong>Apply Filters</strong>. The button shows how many filters are on; <strong>Clear Filters</strong> removes them.</li>
        <li>${e("arrow-down-wide-narrow")}The sort button (for example <strong>Created</strong>) picks the field to sort by, <strong>Ascending</strong> or <strong>Descending</strong>.</li>
        <li>${e("columns-3")}<strong>Columns</strong> - add, remove, rename or drag to reorder columns. <strong>Reset to Default</strong> undoes your changes. Your choice is remembered in this browser.</li>
        <li>${e("refresh-cw")}The round arrow reloads the list.</li>
      </ul>
      ${n(pe,"The Filter box")}
      ${n(me,"Choosing columns")}
      <p>At the bottom, the count shows how many of the matching records are listed; choose 15, 30, 50 or 100 rows a page, or click <strong>Load More</strong> (or keep scrolling). Click a row to open it. On a phone, each record is a card and Filter and Sort open from the bottom of the screen.</p>

      <h3>Deleting several records</h3>
      <p>Tick the boxes at the start of the rows, then click <strong>Delete</strong> in the bar that appears and confirm. This cannot be undone. If your role is not allowed to delete a record, the app refuses and the record stays.</p>

      <h3>Creating and editing a record</h3>
      <ul>
        <li>${e("plus")}<strong>New</strong> (top right of a list) opens an empty form.</li>
        <li>${e("asterisk")}Fields with a red <strong>*</strong> are required. Some fields fill themselves in - for example choosing a budget fills in its partner, grant and location. Greyed-out fields cannot be typed in.</li>
        <li>${e("link")}A linked field (such as <strong>Partner ID</strong>) is a dropdown you can type in to search. The arrow next to it opens the linked record. If what you need is not there and you are allowed to add one, <strong>Create a new ...</strong> at the bottom of the list opens a new form in a new tab, with what you typed already filled in; save it there and pick it in the first tab.</li>
        <li>${e("save")}Click <strong>Save</strong> or press <strong>Ctrl+S</strong> (<strong>⌘S</strong>). A <strong>Not Saved</strong> badge shows while you have unsaved changes.</li>
        <li>${e("triangle-alert")}If something is missing, a message names each field, for example "Budget reference name is required", and they are listed under the form (<strong>Required: ...</strong>), with problems in a table listed separately.</li>
        <li>${e("copy")}Click the record ID next to the title to copy it.</li>
        <li>${e("trash-2")}<strong>Delete</strong> removes the record for good, after asking you to confirm.</li>
      </ul>

      <h3>Tables inside a form</h3>
      <p>Some forms hold a table of lines, such as a budget's expense lines.</p>
      <ul>
        <li>${e("plus")}<strong>Add Row</strong> adds a line, <strong>Search rows</strong> finds one, and the pencil edits a row in a larger box. Each table has its own <strong>Columns</strong> choice.</li>
        <li>${e("ellipsis")}The <strong>⋯</strong> menu on a row (<strong>⋮</strong> on a phone) offers <strong>Duplicate</strong>, <strong>Insert Above</strong>, <strong>Insert Below</strong> and <strong>Remove</strong>. Tick several rows to duplicate or remove them together. Removing asks you to confirm, and removed rows are only gone once you save.</li>
        <li>${e("grip-vertical")}Drag a row by its grip handle to move it (or focus the handle and use the <strong>Up/Down arrow keys</strong>; <strong>Esc</strong> cancels). Not while searching, or on a table you cannot edit.</li>
        <li>${e("list")}A long table shows its first 50 rows (20 on a phone), with <strong>Show more</strong> and <strong>Show all</strong> below.</li>
      </ul>

      <h3>Connections</h3>
      <p>A saved record may show <strong>Connections</strong>: other records that point to it, such as the utilisation reports and disbursements filed under a budget. On a wide screen it is a panel to the right of the form; on a smaller one, a card above it. Each kind of record is a group with its count and total - click the group to fold it open or closed, or use the button next to <strong>Connections</strong> to expand or collapse them all. A group lists its first 5 records (<strong>Show more</strong> for the rest); click one to open it, <strong>New</strong> to create one already linked to this record, or <strong>Open list</strong> to see them all in their list.</p>
    `},{id:"creche-budget",group:"Records",route:"creche-budget",title:"Creche Budget",icon:"indian-rupee",summary:"A partner's grant, creches, dates and approved amounts.",image:be,html:`
      <p>A <strong>Creche Budget</strong> (IDs like <strong>BGD-0007</strong>) is the approved plan for one partner grant. Disbursements and utilisation reports are always filed against a budget. Open the list from <strong>Home › Creche Budget</strong> in the menu.</p>

      <h3>Partner and grant details</h3>
      <ul>
        <li>${e("tag")}<strong>Budget reference name</strong> - the name everyone uses for this budget.</li>
        <li>${e("briefcase")}<strong>Partner ID</strong> - the partner organisation; <strong>Partner Name</strong> fills in from it.</li>
        <li>${e("map-pin")}<strong>Block</strong>, <strong>District</strong>, <strong>State</strong> - where the creches are.</li>
        <li>${e("hash")}<strong>Grant ID</strong>, <strong>Financial year</strong>, <strong>No of creches</strong>.</li>
        <li>${e("calendar")}<strong>Start Date</strong>, <strong>End Date</strong>, <strong>Date of approval</strong> - Year 1 is spread over the first 12 months from the start date, Year 2 over the next 12, Year 3 over the 12 after that, up to the end date.</li>
        <li>${e("circle-dot")}<strong>Budget Status</strong> - <strong>Active</strong> while the budget runs, <strong>Closed</strong> once it is finished. The Dashboard's Budget status filter uses it, and a partner can no longer change a closed budget or anything filed under it.</li>
      </ul>

      <h3>Budget items and allocated amount</h3>
      <p>The <strong>Budget Items List</strong> holds one row per expense line. Choose the <strong>Type of expenses ID</strong> and its type, main head and sub head fill in; then enter either the <strong>Year 1</strong>, <strong>Year 2</strong> and <strong>Year 3</strong> amounts or just a <strong>Total Amount</strong>. When you save, a line's year amounts are added up into its Total Amount; a line with only a total is split equally over the three years. <strong>Total budget</strong> is the sum of the lines and cannot be typed in.</p>

      <h3>The easiest way to create a budget</h3>
      <p>A budget has a long list of expense lines, so finance staff normally create it from Excel instead of by hand: generate the file on <em>Budget Import Template</em>, fill in the amounts, and upload it with <em>Data Import</em> (<strong>Tools › Upload the Utilization</strong> in the menu). The template already contains every expense line and the total formulas.</p>

      <h3>From a budget to its records</h3>
      <p>A saved budget's <strong>Connections</strong> panel lists its <strong>Creche Disbursement</strong> and <strong>Creche Utilisation</strong> records, with <strong>New</strong> to file one against this budget. See <em>Working with lists and forms</em>.</p>
    `},{id:"creche-utilisation",group:"Records",route:"creche-utilisation",title:"Creche Utilisation",icon:"chart-pie",summary:"The monthly report of what was spent.",image:ye,html:`
      <p>A <strong>Creche Utilisation</strong> record (IDs like <strong>CUT-0003</strong>) is a partner's report of what was spent from a budget in one month. One report is expected for every month a budget runs, due by the <strong>5th of the next month</strong> (or the day an administrator has set).</p>
      ${n(we,"The Creche Utilisation list")}

      <h3>Filing a report</h3>
      <ul>
        <li>${e("tag")}Choose the <strong>Budget reference ID</strong>. Partner, grant, location, number of creches and budget status fill in from the budget.</li>
        <li>${e("calendar")}Set the <strong>Financial year</strong> and <strong>Month</strong> the report is for (and the <strong>Date</strong>), and the <strong>No of running creches</strong> that month.</li>
        <li>${e("list")}In <strong>Utilisation Items List</strong>, add a row per expense line with the <strong>Total Amount</strong> spent. <strong>Total Utilisation</strong> is the total of the lines.</li>
        <li>${e("landmark")}Enter the <strong>Bank + Cash Balance as at end of month reported</strong> and any <strong>Interest from Bank</strong>. The Dashboard compares this balance with what should be left (disbursed minus utilised).</li>
        <li>${e("square-check")}Tick <strong>Declaration</strong> to confirm the figures are correct, then <strong>Save</strong>.</li>
      </ul>

      <h3>Using Excel instead</h3>
      <p>With many expense lines it is quicker to use <em>Utilisation Import Template</em>: pick the budget and month, download the file with every line already listed, fill in the amounts and balances, and upload it with <em>Data Import</em> (<strong>Tools › Upload the Utilization</strong>).</p>

      <h3>Good to know</h3>
      <ul>
        <li>${e("lock")}Once the budget is <strong>Closed</strong>, partners can no longer edit its reports.</li>
        <li>${e("triangle-alert")}File one report per budget per month. To correct a figure, open and edit the existing report rather than filing a second one.</li>
      </ul>
    `},{id:"creche-disbursement",group:"Records",route:"creche-disbursement",title:"Creche Disbursement",icon:"send",summary:"Money released to a partner against a budget.",image:ke,html:`
      <p>A <strong>Creche Disbursement</strong> record (IDs like <strong>CDST-0003</strong>) holds the payments released to a partner for one budget. Partners see these amounts as <strong>Received</strong> on the Dashboard.</p>

      <h3>Recording a disbursement</h3>
      <ul>
        <li>${e("tag")}Choose the <strong>Budget reference ID</strong>. Grant, partner, state, block, district, financial year and budget status fill in from the budget.</li>
        <li>${e("plus")}In the <strong>Disbursement</strong> table, click <strong>Add Row</strong> for each payment and enter the <strong>Date of Disbursement</strong> and the <strong>Disbursed Amount</strong>.</li>
        <li>${e("calculator")}<strong>Total Disbursement</strong> is the sum of the rows, and <strong>Balence budget</strong> is what is still to be released.</li>
        <li>${e("save")}Click <strong>Save</strong>.</li>
      </ul>
      <p>Keep adding rows to the same record as further payments are made, so each budget has one disbursement history. The date of each row decides which month it counts in on the Dashboard.</p>
    `},{id:"caregiver-salary",group:"Records",route:"caregiver-salary",title:"Caregiver Salary and Benefits",icon:"dollar-sign",summary:"Caregiver pay ranges and benefits per partner.",image:ve,html:`
      <p><strong>Creche Caregiver Salary and Benefits</strong> (IDs like <strong>CCSB-0005</strong>) records how a partner pays its caregivers. Find it in the menu under the module of the same name.</p>

      <h3>Filling it in</h3>
      <ul>
        <li>${e("briefcase")}<strong>Partner ID</strong> - the partner; its name fills in.</li>
        <li>${e("map-pin")}<strong>Block</strong>, <strong>District</strong>, <strong>State</strong> and <strong>Creche Rural/Urban</strong>.</li>
        <li>${e("users")}<strong>Total No. of Current Caregivers</strong>, and the <strong>Minimum</strong>, <strong>Maximum</strong> and <strong>Average</strong> salary of caregivers.</li>
      </ul>

      <h3>Deductions and benefits</h3>
      <p>Under <strong>Deductions if any from the salary/honorarium</strong>, answer Yes or No for <strong>PF</strong>, <strong>ESI</strong>, <strong>Health Insurance</strong>, <strong>Life Accidental Insurance</strong> and <strong>TDS</strong>. Answering Yes shows extra fields for the details - the employer and employee contribution percentages for PF and ESI, or the annual premium for insurance.</p>

      <h3>Exporting to Excel</h3>
      <p>The list has an <strong>Export Excel</strong> button. Choose <strong>All Records</strong> or <strong>Submitted Only</strong> and click <strong>Export</strong> to download the records as a spreadsheet. Records are submitted in the Desk view (this app has no Submit button), so use All Records unless your team submits them there.</p>
    `},{id:"creche-partners",group:"Records",route:"creche-partners",title:"Creche Partners",icon:"briefcase",summary:"The partner organisations budgets are given to.",image:xe,html:`
      <p><strong>Creche Partners</strong> (IDs like <strong>CRP-00002</strong>) is the list of partner organisations. Every budget, disbursement, utilisation report and caregiver salary record points to one of them.</p>

      <h3>Adding a partner</h3>
      <p>Click <strong>New</strong>, type the <strong>Partner Name</strong> and click <strong>Save</strong>. You can also add a partner from a budget form: type the name in the <strong>Partner ID</strong> field and choose <strong>Create a new Creche Partners</strong> at the bottom of the list. The new partner form opens in a new tab with the name filled in; save it, then go back and pick it.</p>

      <h3>A partner's budgets</h3>
      <p>Open a partner to see <strong>Connections</strong>: every <strong>Creche Budget</strong> for that partner, with a count. Click one to open it, or <strong>New</strong> to start a new budget for the partner. The page is under <strong>Master Data &amp; Settings</strong> in the menu.</p>
    `},{id:"budget-utilisation-report",group:"Reports",route:"budget-utilisation-report",title:"Budget Utilisation Report",icon:"clipboard-list",summary:"Budget, disbursement and utilisation side by side, exportable to Excel.",image:Ce,html:`
      <p>The <strong>Budget Utilisation Report</strong> puts every budget's approved amount, disbursements, utilisation and bank balance in one table, grouped the way you choose. It is for finance staff.</p>

      <h3>Grouping</h3>
      <p>The buttons at the top left choose how rows are grouped: <strong>Partner Wise</strong> (the default), <strong>Budget Wise</strong>, <strong>State</strong>, <strong>District</strong> or <strong>Block</strong>. The first column's heading follows the grouping (for example <strong>Partner / Budget</strong> or <strong>State / Partner</strong>). Group rows are shaded; click the arrow on one to fold it open or closed. In <strong>Budget Wise</strong> every budget is its own row, with nothing to fold. A <strong>Grand Total</strong> row closes the table.</p>
      ${n($e,"The report grouped Budget Wise")}

      <h3>Filters</h3>
      <ul>
        <li>${e("list-filter")}<strong>Partner</strong>, <strong>Budget Reference</strong>, <strong>Grant ID</strong>, <strong>State</strong>, <strong>District</strong>, <strong>Block</strong>, <strong>Financial Year</strong> and <strong>Month</strong> - each can take several values. Choosing a partner narrows the Budget Reference and Grant ID lists to that partner, and clears any budget reference, grant ID, state, district or block you had already picked.</li>
        <li>${e("calendar")}<strong>Start Date</strong> and <strong>End Date</strong> limit the period. With a period (or a Financial Year or Month) chosen, budgets with no budget, disbursement or utilisation in it are left out.</li>
        <li>${e("refresh-cw")}The report updates by itself a moment after each change. <strong>Clear all</strong> removes every filter and goes back to <strong>Partner Wise</strong>; <strong>Refresh</strong> reloads.</li>
      </ul>

      <h3>Reading the columns</h3>
      <ul>
        <li>${e("info")}Budget details: Partner ID, State, Budget Approval FY, No of Creches, Start and End Date, Grant ID.</li>
        <li>${e("wallet")}<strong>Approved Budget</strong>, <strong>Utilisation</strong> and <strong>Disbursed Amount</strong>.</li>
        <li>${e("landmark")}<strong>Unutilized Disbursement</strong> (disbursed minus utilised), <strong>Unutilized Disb. - Bank Balance</strong> (the difference) and <strong>Reported Bank Balance</strong>.</li>
        <li>${e("percent")}<strong>Budget vs Utilized %</strong> and <strong>Disbursed vs Utilized %</strong>.</li>
      </ul>
      <p>Turn on <strong>Show full numbers</strong> for exact amounts instead of ₹ Cr / ₹ L. On a phone, the filters sit behind a <strong>Filters</strong> button (with how many are on), and each row is a card with <strong>More details</strong>.</p>

      <h3>Exporting</h3>
      <p>Click <strong>Export</strong> to download the report, with your current grouping and filters, as an Excel file.</p>
    `},{id:"budget-import-template",group:"Data import",route:"budget-import-template",title:"Budget Import Template",icon:"file-spreadsheet",summary:"Generate a ready-to-fill Excel file for a new budget.",image:De,html:`
      <p>This page builds an Excel file for a new budget with the partner details filled in and every expense line already listed, so you only add the amounts. You then upload it with <em>Data Import</em>.</p>

      <h3>Step 1 - Enter the budget details</h3>
      <p>Fill in <strong>Budget Reference Name</strong>, <strong>Partner Name</strong> (the <strong>Grant ID</strong> field next to it cannot be typed in), <strong>State</strong>, <strong>No. of Crèches</strong>, <strong>Financial Year</strong>, <strong>Date of Approval</strong>, <strong>Start Date</strong> and <strong>End Date</strong>. The <strong>Partner &amp; Budget Details</strong> card repeats what you entered, and <strong>Budget Items Lines</strong> previews every expense line the file will contain.</p>

      <h3>Step 2 - Generate and check</h3>
      <ul>
        <li>${e("download")}Click <strong>Generate Import Template</strong>. A missing required field, or a Start Date after the End Date, is reported before anything downloads.</li>
        <li>${e("square-check")}In <strong>Check Basic Details</strong>, review the values, tick the declaration that they are correct, and click <strong>Confirm &amp; Download</strong>.</li>
      </ul>

      <h3>Step 3 - Fill in the file</h3>
      <p>The file has one sheet, <strong>Creche Budget</strong>, with one row per expense line. Enter <strong>Year 1</strong>, <strong>Year 2</strong> and <strong>Year 3</strong> for each line (they start at 0). <strong>Total Amount</strong> (green) and <strong>Total budget</strong> (yellow) are formulas that add up by themselves. Don't rename columns, and leave the hidden columns (Partner ID, Type of expenses ID, Notes) alone - they link each row to the right partner and expense line.</p>

      <h3>Step 4 - Upload it</h3>
      <p>Go to <em>Data Import</em> (<strong>Tools › Upload the Utilization</strong>), choose <strong>Creche Budget</strong> and <strong>Insert New Records</strong>, and attach the file.</p>
    `},{id:"utilisation-import-template",group:"Data import",route:"utilisation-import-template",title:"Utilisation Import Template",icon:"file-spreadsheet",summary:"Generate a ready-to-fill Excel file for a monthly utilisation report.",image:Te,html:`
      <p>This page builds the Excel file for one month's utilisation report on an existing budget, with every expense line listed. Fill in the amounts and upload it with <em>Data Import</em>.</p>

      <h3>Step 1 - Pick the budget and month</h3>
      <ul>
        <li>${e("tag")}Choose the <strong>Budget Reference Name</strong>. Only budgets you can see are listed. Partner, grant, state, creches, block and district fill in by themselves.</li>
        <li>${e("calendar")}Check <strong>Financial Year</strong> and <strong>Month</strong> - they start at the current month; change them to the month you are reporting.</li>
      </ul>
      <p>The <strong>Partner &amp; Utilisation Details</strong> card repeats what you chose, and <strong>Utilisation Items Lines</strong> previews every expense line the file will contain.</p>

      <h3>Step 2 - Generate and check</h3>
      <p>Click <strong>Generate Import Template</strong>, check the values in <strong>Check Basic Details</strong>, tick the declaration and click <strong>Confirm &amp; Download</strong>.</p>

      <h3>Step 3 - Fill in the file</h3>
      <p>On the <strong>Creche Utilisation</strong> sheet, enter the <strong>Total Amount</strong> spent on each line (lines with no spending can stay 0). <strong>Total Utilisation</strong> adds up by itself. Fill in <strong>No of running creches</strong>, <strong>Bank + Cash Balance as at end of month reported</strong> and <strong>Interest from Bank</strong>; <strong>Notes</strong> is optional. Leave the hidden columns and the column names as they are.</p>

      <h3>Step 4 - Upload it</h3>
      <p>Go to <em>Data Import</em> (<strong>Tools › Upload the Utilization</strong>), choose <strong>Creche utilisation</strong> and <strong>Insert New Records</strong>, and attach the file.</p>
    `},{id:"data-import",group:"Data import",route:"data-import",title:"Data Import",icon:"arrow-up-to-line",summary:"Upload a filled-in Excel or CSV file.",image:Se,html:`
      <p><strong>Data Import</strong> (in the menu as <strong>Upload the Utilization</strong>, under <strong>Tools</strong>) brings the rows of an Excel or CSV file into the app as records. The list shows your past imports; click <strong>New</strong> to start one.</p>
      ${n(Ie,"Past imports")}

      <h3>Step 1 - What are you importing?</h3>
      <ul>
        <li>${e("database")}<strong>Document type</strong> - for example <strong>Creche utilisation</strong> or <strong>Creche Budget</strong>.</li>
        <li>${e("git-branch")}<strong>Import type</strong> - <strong>Insert New Records</strong> adds the rows in your file; <strong>Update Existing Records</strong> changes the records whose ID matches a row.</li>
        <li>${e("arrow-right")}Click <strong>Continue</strong> (<strong>Save changes</strong> when you reopen an import).</li>
      </ul>

      <h3>Step 2 - Get a template and attach your file</h3>
      <p>If you made your file on an Import Template page, just attach it. Otherwise choose the template's <strong>Columns</strong> (Mandatory fields or All fields), <strong>Contents</strong> (Blank template or Existing records, useful for updates) and <strong>Format</strong> (Excel or CSV), and click <strong>Download template</strong>. Then attach your file (.xlsx, .xls or .csv).</p>

      <h3>Step 3 - Preview</h3>
      <p>The app reads the file and shows its rows, with each column marked with the field it will fill (or <strong>Not imported</strong>). Problems are listed under <strong>N issues to review</strong>, as <strong>Row N: ...</strong> or <strong>Column X: ...</strong>. Fix them in your file and attach it again, or click <strong>Reload</strong>. When it says <strong>No issues found</strong>, you are ready.</p>

      <h3>Step 4 - Import</h3>
      <ul>
        <li>${e("play")}Click <strong>Start import</strong> at the top right of the page. It appears once a file is attached and works once the preview has loaded without errors. Progress shows rows processed, succeeded and failed; <strong>Stop import</strong> (in the same place) halts it, and afterwards the button reads <strong>Re-run import</strong>.</li>
        <li>${e("list")}The <strong>Result</strong> log lists every row with its status, the record it created and any message. Switch between <strong>All</strong>, <strong>Failed</strong> and <strong>Success</strong>; Failed shows what went wrong.</li>
        <li>${e("download")}If some rows failed, <strong>Export rows with errors</strong> gives you a file of just those rows to fix and import again.</li>
      </ul>
    `},{id:"help-support",group:"Help",title:"Help & Support",icon:"life-buoy",summary:"Raise or check a support ticket, and see your notifications.",html:`
      <p>Clicking <strong>Help Desk</strong> at the top of the sidebar (shown when your organisation has a Help Desk set up) (or under <strong>Support</strong> in the phone menu) takes you straight to the Foundation's centralized Helpdesk portal in a new browser tab - it's not a page inside this app. The Helpdesk is for anything that can't be resolved at the user-admin level: whenever a technical or project-related issue needs escalation, this is where it goes. You're already mapped to your relevant project(s) on the portal, so you should be able to log in and see them right away.</p>

      <h3>Logging in</h3>
      <ul>
        <li>${e("user")}<strong>Username</strong> is your registered/official email ID.</li>
        <li>${e("key-round")}<strong>Password</strong> - if you don't have one yet (or forget it), click <strong>Forgot Password</strong> on the login page to set/reset it.</li>
        <li>${e("mail")}Trouble logging in? Email <strong>tech4socialsector@azimpremjifoundation.org</strong> and they'll sort it out.</li>
      </ul>

      <h3>Raising a ticket</h3>
      <p>After logging in you land on <strong>Tickets</strong> (your tickets so far). The sidebar also has a <strong>Knowledge Base</strong> of ready answers to common questions - worth a quick look first.</p>
      <ul>
        <li>${e("plus")}<strong>1.</strong> Click <strong>New Ticket</strong>. The form opens with <strong>Project Name</strong>, <strong>Priority</strong>, <strong>Ticket Categories</strong> and <strong>Subject</strong>; fields marked with a red <strong>*</strong> are required.</li>
      </ul>
      ${n(Be,"The Helpdesk New Ticket form: Project Name, Priority and Ticket Categories dropdowns and a Subject box")}
      <ul>
        <li>${e("folder")}<strong>2.</strong> <strong>Project Name</strong> - open the list and pick the creche finance project for anything about this app. Type in the Search box to find it quickly; only the projects you're mapped to are listed.</li>
      </ul>
      ${n(_e,"The Project Name dropdown open with a Search box and a list of projects")}
      <ul>
        <li>${e("users")}<strong>3.</strong> <strong>Team</strong> - appears once you've picked a project. Choose the team listed for it.</li>
        <li>${e("arrow-up-down")}<strong>4.</strong> <strong>Priority</strong> - <strong>Low</strong>, <strong>Medium</strong>, <strong>High</strong> or <strong>Urgent</strong>. Keep Urgent for something that stops your work completely (for example, partners cannot file their utilisation reports before the 5th).</li>
      </ul>
      ${n(Ae,"The Priority dropdown open showing High, Low, Medium and Urgent")}
      <ul>
        <li>${e("list")}<strong>5.</strong> <strong>Ticket Categories</strong> - what the ticket is about: <strong>APP</strong> (access, login or the app in general), <strong>Dashboard</strong> or <strong>Reports</strong> (a figure or a report page).</li>
        <li>${e("list-filter")}<strong>6.</strong> <strong>Ticket Type</strong> - appears after the category; pick the closest match.</li>
      </ul>
      ${n(Fe,"The Ticket Categories dropdown open showing APP, Dashboard and Reports")}
      <ul>
        <li>${e("type")}<strong>7.</strong> <strong>Subject</strong> - one short line, e.g. "Need access to the app" or "Utilisation for BGD-0007 looks wrong on the Dashboard". As you type, the Helpdesk searches the Knowledge Base and shows matching answers below it; if one solves the problem, you don't need to raise the ticket.</li>
        <li>${e("file-text")}<strong>8.</strong> <strong>Description</strong> - write the details in the box at the bottom: what you were doing, which page, which record (its ID helps - click it on the form to copy it), the period, what you expected and what you saw. For an access request, list each person's email and mobile number. Use the paperclip to attach a screenshot or file.</li>
        <li>${e("send")}<strong>9.</strong> Click <strong>Submit</strong> to raise the ticket (or <strong>Discard</strong> to throw the draft away).</li>
      </ul>
      ${n(Ue,"A filled-in ticket: Project Name, Team, Priority, Ticket Categories and Ticket Type set, the Subject 'Need access to the app', the Knowledge Base answer area, and the description with Discard and Submit buttons")}
      <p>The example above is filled in for a different project - for this app, choose the creche finance project.</p>

      <h3>What happens next</h3>
      <ul>
        <li>${e("mail-check")}The moment a ticket is saved, both you (the requestor) and the person it's assigned to get an email notification right away.</li>
        <li>${e("bell")}You'll keep getting email updates every time its status changes - In Progress, Resolved, Closed, and so on.</li>
        <li>${e("eye")}You can also log back into the portal any time to check a ticket's live status yourself, instead of waiting on email.</li>
      </ul>
      <p>Questions about access or the setup itself also go to <strong>tech4socialsector@azimpremjifoundation.org</strong>.</p>

      <h3>Notifications</h3>
      <p><strong>Notifications</strong>, just below User Guide, lists messages sent to you by the app, such as alerts about records you are involved with. It opens in the Desk view; use your browser's back button to return.</p>

      <h3>This guide</h3>
      <p>You can come back to this guide at any time from <strong>User Guide</strong> at the top of the sidebar (under <strong>Support</strong> in the phone menu), or by searching for it.</p>
    `}],Re={key:1,class:"mt-4 flex flex-col gap-5"},Ee={class:"mb-2 flex items-center gap-3"},Ne={class:"type-card-title flex-shrink-0 !text-ink-gray-6"},Ge={class:"grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 min-[1600px]:grid-cols-4"},Me={class:"guide-card-icon flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-surface-gray-2 text-ink-gray-6"},Ye={class:"min-w-0"},Oe={class:"block text-sm font-semibold text-ink-gray-9"},Le={class:"mt-0.5 line-clamp-2 block text-xs leading-snug text-ink-gray-5"},je={class:"flex flex-col gap-8 sm:mt-5 lg:flex-row lg:items-start lg:gap-14 xl:px-[120px]"},We={class:"min-w-0 flex-1"},He={class:"guide-title max-sm:hidden"},ze=["src","alt"],qe=["innerHTML"],Ke={class:"mt-12 border-t border-outline-gray-2 pt-8"},Ve={class:"flex items-center gap-3"},Ze=["disabled","aria-label"],Je={class:"flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1.5"},Xe=["aria-label","title","aria-current","onClick"],Qe=["disabled","aria-label"],et={class:"mt-3 text-center text-xs text-ink-gray-5"},tt={key:0,class:"hidden shrink-0 lg:sticky lg:top-6 lg:block lg:w-48","aria-label":"On this page"},ot={class:"mt-2 flex flex-col gap-1 border-l border-outline-gray-2"},st=["href","onClick"],rt={__name:"UserGuide",props:{topicId:{type:String,default:null}},setup(k){const w=k,C=z(),$=P(null),B=f(()=>{const o=new Set;for(const t of y.data||[])if(t.is_group)for(const i of t.children||[])o.add(i.route);else o.add(t.route);return o}),_=f(()=>!y.data&&y.loading),g=f(()=>Pe.filter(o=>!o.route||B.value.has(o.route))),A=f(()=>{const o=new Map;for(const t of g.value){const i=Y.includes(t.group)?t.group:"More";o.has(i)||o.set(i,[]),o.get(i).push(t)}return[...Y,"More"].filter(t=>o.has(t)).map(t=>({label:t,sections:o.get(t)}))}),h=f(()=>g.value.findIndex(o=>o.id===w.topicId)),c=f(()=>g.value[h.value]||null),b=f(()=>h.value>0?g.value[h.value-1]:null),u=f(()=>h.value>=0&&h.value<g.value.length-1?g.value[h.value+1]:null);G(c,o=>{Z.value=o?o.title:"User Guide"},{immediate:!0});function R(o){return o?{name:"UserGuide",params:{topicId:o}}:{name:"UserGuide"}}function O(){var o;return(o=$.value)==null?void 0:o.closest("main")}function v(o){var t;C.push(R(o)),(t=O())==null||t.scrollTo({top:0,behavior:"smooth"})}function L(o){var t;(t=document.getElementById(o))==null||t.scrollIntoView({behavior:"smooth",block:"start"})}function E(o){var i;if(!c.value||o.altKey||o.ctrlKey||o.metaKey)return;const t=document.activeElement;t&&(t.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(t.tagName))||(i=t==null?void 0:t.closest)!=null&&i.call(t,"[role=dialog], flow-launcher")||(o.key==="ArrowRight"&&u.value&&v(u.value.id),o.key==="ArrowLeft"&&b.value&&v(b.value.id))}W(()=>{var o,t;document.addEventListener("keydown",E),!y.data&&!y.loading&&((t=(o=y).fetch)==null||t.call(o))}),H(()=>document.removeEventListener("keydown",E));const N=P(null),D=P([]);return G(()=>{var o;return(o=c.value)==null?void 0:o.id},async o=>{var i;if(D.value=[],!o)return;await J();const t=((i=N.value)==null?void 0:i.querySelectorAll("h3"))||[];D.value=Array.from(t).map((r,d)=>(r.id||(r.id=`${o}-heading-${d}`),{id:r.id,text:r.textContent}))},{immediate:!0}),(o,t)=>{const i=q("RouterLink");return a(),F(X,null,{default:U(()=>[s("div",{ref_key:"guideRoot",ref:$,class:"w-full"},[c.value?(a(),l(p,{key:1},[x(i,{to:{name:"UserGuide"},class:"inline-flex items-center gap-1.5 text-sm font-medium text-ink-gray-6 hover:text-ink-gray-9 max-sm:hidden"},{default:U(()=>[x(S,{name:"arrow-left",class:"h-4 w-4"}),t[4]||(t[4]=I(" Back to guide ",-1))]),_:1}),s("div",je,[s("article",We,[s("h1",He,m(c.value.title),1),c.value.image?(a(),l("img",{key:0,src:c.value.image,alt:c.value.title,class:"guide-hero mt-5 block max-sm:mt-0 w-full rounded-md border border-outline-gray-2"},null,8,ze)):M("",!0),s("div",{ref_key:"articleBody",ref:N,class:"guide-prose mt-5",innerHTML:c.value.html},null,8,qe),s("div",Ke,[s("div",Ve,[s("button",{type:"button",class:"guide-step-btn",disabled:!b.value,"aria-label":b.value?`Previous: ${b.value.title}`:"No previous topic",onClick:t[0]||(t[0]=r=>b.value&&v(b.value.id))},[x(S,{name:"arrow-left",class:"h-4 w-4"})],8,Ze),s("div",Je,[(a(!0),l(p,null,T(g.value,(r,d)=>(a(),l("button",{key:r.id,type:"button",class:K(["guide-dot",{current:d===h.value}]),"aria-label":r.title,title:r.title,"aria-current":d===h.value?"step":void 0,onClick:nt=>v(r.id)},null,10,Xe))),128))]),s("button",{type:"button",class:"guide-step-btn",disabled:!u.value,"aria-label":u.value?`Next: ${u.value.title}`:"No next topic",onClick:t[1]||(t[1]=r=>u.value&&v(u.value.id))},[x(S,{name:"arrow-right",class:"h-4 w-4"})],8,Qe)]),s("p",et,[I(m(h.value+1)+" of "+m(g.value.length)+" ",1),u.value?(a(),l(p,{key:0},[I(" · Next: "+m(u.value.title),1)],64)):(a(),l(p,{key:1},[I(" · You've reached the end of the guide.")],64))])])]),D.value.length?(a(),l("nav",tt,[t[5]||(t[5]=s("div",{class:"type-label"},"On this page",-1)),s("ul",ot,[(a(!0),l(p,null,T(D.value,r=>(a(),l("li",{key:r.id},[s("a",{href:`#${r.id}`,class:"-ml-px block border-l-2 border-transparent px-3 py-1 text-sm text-ink-gray-6 hover:border-outline-gray-4 hover:text-ink-gray-9",onClick:V(d=>L(r.id),["prevent"])},m(r.text),9,st)]))),128))])])):M("",!0)])],64)):(a(),l(p,{key:0},[t[3]||(t[3]=s("h1",{class:"type-page-title"},"User Guide",-1)),_.value?(a(),F(ee,{key:0,class:"mt-4"})):(a(),l("div",Re,[(a(!0),l(p,null,T(A.value,r=>(a(),l("section",{key:r.label},[s("div",Ee,[s("h2",Ne,m(r.label),1),t[2]||(t[2]=s("span",{class:"h-px flex-1 bg-surface-gray-3"},null,-1))]),s("div",Ge,[(a(!0),l(p,null,T(r.sections,d=>(a(),F(i,{key:d.id,to:R(d.id),class:"guide-card group flex items-center gap-3 rounded-lg border border-outline-gray-2 bg-surface-white p-2 pr-3 text-left shadow-sm"},{default:U(()=>[s("span",Me,[x(S,{name:d.icon||"file-text",class:"h-5 w-5"},null,8,["name"])]),s("span",Ye,[s("span",Oe,m(d.title),1),s("span",Le,m(d.summary),1)])]),_:2},1032,["to"]))),128))])]))),128))]))],64))],512)]),_:1})}}},gt=j(rt,[["__scopeId","data-v-6bbaad6f"]]);export{gt as default};
