import { createRouter, createWebHistory, START_LOCATION } from "vue-router";
import { session, initialUserCheck, userResource, afterLoginPath } from "@/data/session";
import { doctypeForRouteSlug, initialRoutableDoctypesLoad } from "@/data/doctypeRoutes";
import { pageTitle } from "@/data/pageTitle";
import { showMobileMenu, showMobileProfile } from "@/data/mobileMenu";
import { showCommandPalette } from "@/data/commandPalette";

const routes = [
	{
		path: "/login",
		name: "Login",
		component: () => import("@/pages/Login.vue"),
	},
	{
		path: "/",
		redirect: "/home",
	},
	// The Dashboard's URL is /home (user's request); old /dashboard links and
	// bookmarks still resolve, keeping their filters.
	{
		path: "/dashboard",
		redirect: (to) => ({ path: "/home", query: to.query, hash: to.hash }),
	},
	{
		path: "/home",
		name: "Dashboard",
		// The Explore-style Home (modelled on Budget MIS's Home page).
		component: () => import("@/pages/Home.vue"),
	},
	{
		path: "/budget-utilisation-report",
		name: "BudgetUtilisationReport",
		component: () => import("@/pages/BudgetUtilisationReport.vue"),
	},
	{
		path: "/budget-import-template",
		name: "BudgetImportTemplate",
		component: () => import("@/pages/BudgetImportTemplate.vue"),
	},
	{
		path: "/utilisation-import-template",
		name: "UtilisationImportTemplate",
		component: () => import("@/pages/UtilisationImportTemplate.vue"),
	},
	// The User Guide: /user-guide is the topic index, /user-guide/<topic>
	// one article (see data/userGuideContent.js). Before the generic
	// /:doctypeRoute routes, which would otherwise claim the path.
	{
		path: "/user-guide/:topicId?",
		name: "UserGuide",
		component: () => import("@/pages/UserGuide.vue"),
		props: true,
	},
	// Guided Data Import (before the generic doctype routes, which would
	// otherwise render Frappe's raw Data Import form for these paths).
	{
		path: "/data-import/new",
		name: "DataImportNew",
		component: () => import("@/pages/DataImportPage.vue"),
		meta: { remountOnParamChange: true },
	},
	{
		path: "/data-import/:name",
		name: "DataImportView",
		component: () => import("@/pages/DataImportPage.vue"),
		meta: { remountOnParamChange: true },
		props: true,
	},
	// Generic doctype list/form - any doctype get_routable_doctypes() returns
	// (see data/doctypeRoutes.js, backed by the admin-configurable Sidebar
	// Item doctype) renders here purely from its live Frappe metadata, no
	// per-doctype Vue page needed. `remountOnParamChange` forces
	// a fresh component instance when only :name or :doctypeRoute changes
	// (e.g. navigating from one record straight to another via a Link field's
	// "open" button) - without it, Vue Router reuses the existing
	// DoctypeForm/DoctypeList instance and its internal state (loaded doc,
	// `values`, active tab, etc.) would otherwise carry over from the
	// previous record.
	{
		path: "/:doctypeRoute",
		name: "DoctypeList",
		// DoctypeList, or a doctype's own page (User -> UsersDirectory).
		component: () => import("@/pages/DoctypeListSwitch.vue"),
		meta: { remountOnParamChange: true },
		props: (route) => ({ doctype: route.meta.resolvedDoctype }),
	},
	{
		path: "/:doctypeRoute/new",
		name: "DoctypeNew",
		// DoctypeForm, or a doctype's own new-record page (reminder rules).
		component: () => import("@/pages/DoctypeFormSwitch.vue"),
		meta: { remountOnParamChange: true },
		props: (route) => ({ doctype: route.meta.resolvedDoctype, isNew: true }),
	},
	{
		path: "/:doctypeRoute/:name",
		name: "DoctypeForm",
		// DoctypeForm, or a doctype's own record page (User -> UserProfile,
		// whose Edit goes on to DoctypeEdit below).
		component: () => import("@/pages/DoctypeFormSwitch.vue"),
		meta: { remountOnParamChange: true },
		props: (route) => ({ doctype: route.meta.resolvedDoctype, name: route.params.name }),
	},
	// The edit page of a doctype whose record URL shows its own page.
	{
		path: "/:doctypeRoute/:name/edit",
		name: "DoctypeEdit",
		// The doctype's own edit page (User -> UserEdit), else DoctypeForm.
		component: () => import("@/pages/DoctypeFormSwitch.vue"),
		meta: { remountOnParamChange: true },
		props: (route) => ({
			doctype: route.meta.resolvedDoctype,
			name: route.params.name,
			edit: true,
		}),
	},
	// Anything else (a mistyped or stale URL, an old bookmark) lands on the
	// Dashboard, same as the post-login landing page.
	{
		path: "/:pathMatch(.*)*",
		redirect: "/home",
	},
];

let router = createRouter({
	history: createWebHistory("/creche-reports"),
	routes,
});

// Browser Back/Forward (and other in-SPA navigations) never re-check the
// server session on their own - Vue Router just swaps the client-side
// route from cached history state. Re-validate only when it can actually
// have changed: on the app's very first navigation, and when the tab
// regains focus after being hidden (the moment a session could have died
// elsewhere) - not on every single navigation, which would make each click
// wait on a round trip.
const REVALIDATE_INTERVAL_MS = 60_000;
let lastCheckedAt = 0;

async function recheckAuthIfStale() {
	const now = Date.now();
	if (now - lastCheckedAt < REVALIDATE_INTERVAL_MS) return;
	lastCheckedAt = now;
	await userResource.fetch().catch(() => {});
}

if (typeof document !== "undefined") {
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "visible") {
			lastCheckedAt = 0;
			userResource.fetch().catch(() => {});
		}
	});
}

// A finished navigation dismisses the mobile menu sheet and the search
// palette. Done here, not in a component: every page wraps itself in its own
// AppLayout, so MobileNav is a NEW instance on each page and a route watch
// inside it never sees the change. afterEach (not beforeEach) because by now
// the URL has changed, so useBackButtonClose leaves the history alone instead
// of calling history.back(), which would undo this very navigation.
router.afterEach(() => {
	showMobileMenu.value = false;
	showMobileProfile.value = false;
	showCommandPalette.value = false;
});

router.beforeEach(async (to, from, next) => {
	// DoctypeList/DoctypeForm set this themselves once their record loads, but
	// nothing ever cleared it again - navigating away to a route that doesn't
	// set its own (Dashboard, the report page) left the PREVIOUS page's title
	// showing in MobileShell's header bar. Resetting it here, before the next
	// route's component even mounts, means a page that sets its own title
	// still overwrites this synchronously on its next tick, and one that
	// doesn't correctly falls through to routeLabel instead of stale text.
	if (to.name !== from.name) pageTitle.value = "";

	if (from === START_LOCATION) {
		// On the app's very first navigation, session.user isn't known yet - it's
		// only set once the initial frappe.auth.get_logged_user call resolves.
		// Awaiting that here (a no-op after it's settled) avoids treating "not
		// checked yet" as "logged out" and bouncing a real session to /login.
		// Same reasoning for the routable-doctypes map: a hard page load landing
		// straight on /:doctypeRoute could otherwise run the resolution below
		// before get_routable_doctypes()'s own GET has come back, bouncing a
		// perfectly valid route to Dashboard just because the map was still
		// empty at that instant.
		//
		// Lazy route components only start downloading after every guard has
		// resolved, so on a hard load the page's code waited for these round
		// trips first. Start fetching it now, in parallel (the router's own
		// later import() gets the same module from cache).
		for (const record of to.matched) {
			for (const component of Object.values(record.components || {})) {
				if (typeof component === "function") component()?.catch?.(() => {});
			}
		}
		// A user rendered into the page (website_context.py boot; the page is
		// never cached, so it is this request's session) is trusted for this
		// first decision - get_logged_user still runs, and if it says the
		// session is gone, session.js's watcher sends the tab to Login.
		await Promise.all([
			session.user ? null : initialUserCheck.catch(() => {}),
			initialRoutableDoctypesLoad,
		]);
	} else {
		await recheckAuthIfStale();
	}

	if (to.name !== "Login" && !session.user) {
		next({ name: "Login" });
		return;
	}
	if (to.name === "Login" && session.user) {
		// Already signed in: go where the login was asked to return to (a desk
		// page leaves the app, so a full load), else Home.
		const target = afterLoginPath(to.query);
		const home = router.resolve({ name: "Dashboard" }).href;
		if (target !== home && !target.startsWith(router.options.history.base + "/")) {
			window.location.replace(target);
			next(false);
			return;
		}
		next(
			target === home
				? { name: "Dashboard" }
				: target.slice(router.options.history.base.length)
		);
		return;
	}

	// Resolve the generic /:doctypeRoute/... routes' slug against the live
	// routable-doctypes map (see data/doctypeRoutes.js, backed by the
	// admin-configurable Sidebar Item doctype) - not a fixed JS allowlist, so
	// any doctype an admin points a Sidebar Item at becomes navigable without
	// a frontend code change. An unmapped slug (mistyped, old bookmark, a
	// doctype no Sidebar Item references, or one the signed-in user can't
	// read) lands on Dashboard instead of rendering a page with no doctype to
	// fetch metadata for.
	if (to.params.doctypeRoute) {
		// A push by NAME ({ name: "DoctypeNew", params: { doctypeRoute:
		// "data-import" } }, as DoctypeList's New button does) renders that
		// generic record even when its URL belongs to a dedicated route
		// declared earlier (/data-import/new -> the guided DataImportPage).
		// Re-resolve by path so the URL always decides the page.
		const byPath = router.resolve(to.fullPath);
		if (byPath.name !== to.name) {
			next({ path: to.fullPath });
			return;
		}
		const doctype = doctypeForRouteSlug(to.params.doctypeRoute);
		if (!doctype) {
			next({ name: "Dashboard" });
			return;
		}
		to.meta.resolvedDoctype = doctype;
	}

	next();
});

export default router;
