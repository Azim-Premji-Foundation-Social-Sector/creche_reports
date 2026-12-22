<template>
	<div class="login-shell flex h-dvh flex-col overflow-y-auto bg-surface-white">
		<div
			class="relative flex flex-1 items-center justify-center overflow-hidden px-6 py-10 sm:px-8"
		>
			<!-- Ambient wash + drifting finance icons (as in Budget MIS). Decoration only,
      kept to the edges so they never sit behind the form. -->
			<div class="login-blob login-blob-a" aria-hidden="true" />
			<div class="login-blob login-blob-b" aria-hidden="true" />
			<!-- From lg: the programme's story (ProgrammeFlow). Smaller screens have no
      room beside the form for it, so they keep the light drifting icons. -->
			<ProgrammeFlow class="hidden lg:block" />
			<div class="lg:hidden">
				<span
					v-for="(ic, i) in floatingIcons"
					:key="i"
					class="login-float"
					:class="ic.cls"
					:style="{
						left: ic.x,
						top: ic.y,
						'--s': ic.size + 'px',
						'--dur': ic.dur + 's',
						'--delay': ic.delay + 's',
					}"
					aria-hidden="true"
				>
					<LucideIcon :name="ic.name" class="h-full w-full" />
				</span>
			</div>

			<div class="relative w-full max-w-sm">
				<div class="mb-8 flex flex-col items-center gap-3 text-center">
					<img
						v-if="appLogo"
						:src="appLogo"
						class="login-logo-in h-14 object-contain sm:h-16"
						alt=""
					/>
					<span
						v-else
						class="login-logo-in flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1E5FA8] text-2xl font-semibold text-white"
						aria-hidden="true"
						>{{ appName.charAt(0) }}</span
					>
					<span
						style="--d: 100ms"
						class="login-step login-app-name text-xl tracking-tight text-ink-gray-9"
					>
						{{ appName }}
					</span>
				</div>
				<h1
					class="login-step text-center text-2xl font-semibold text-ink-gray-9"
					style="--d: 160ms"
				>
					Welcome back
				</h1>
				<p class="login-step mt-1 text-center text-sm text-ink-gray-5" style="--d: 220ms">
					Sign in to track creche programme funds released to partner NGOs and how they
					are used.
				</p>

				<div class="login-step" style="--d: 280ms">
					<form
						class="login-form mt-8 flex flex-col gap-5 bg-surface-white sm:rounded-2xl sm:border sm:p-7 sm:shadow-lg"
						:class="[
							shake && 'login-form-shake',
							loginResource.loading && 'login-busy',
							loginResource.error ? 'sm:border-red-300' : 'sm:border-outline-gray-2',
						]"
						@submit.prevent="submit"
						@animationend="shake = false"
					>
						<div class="login-field-in" style="animation-delay: 60ms">
							<FormControl
								type="text"
								label="Email"
								v-model="email"
								autocomplete="username"
								inputmode="email"
								autocapitalize="none"
								autocorrect="off"
								spellcheck="false"
								enterkeyhint="next"
								required
								@update:modelValue="clearError"
							>
								<template #prefix>
									<LucideIcon name="mail" class="h-4 w-4 text-ink-gray-4" />
								</template>
							</FormControl>
						</div>
						<div class="login-field-in" style="animation-delay: 140ms">
							<FormControl
								:type="showPassword ? 'text' : 'password'"
								label="Password"
								v-model="password"
								autocomplete="current-password"
								enterkeyhint="go"
								required
								@update:modelValue="clearError"
							>
								<template #prefix>
									<LucideIcon name="lock" class="h-4 w-4 text-ink-gray-4" />
								</template>
								<template #suffix>
									<button
										type="button"
										tabindex="-1"
										class="flex h-full items-center text-ink-gray-4 hover:text-ink-gray-6"
										:aria-label="
											showPassword ? 'Hide password' : 'Show password'
										"
										@click="showPassword = !showPassword"
									>
										<LucideIcon
											:name="showPassword ? 'eye-off' : 'eye'"
											class="h-4 w-4"
										/>
									</button>
								</template>
							</FormControl>
							<button
								type="button"
								class="mt-1.5 text-xs text-ink-gray-5 hover:text-ink-gray-7 hover:underline"
								@click="openForgotPassword"
							>
								Forgot password?
							</button>
						</div>
						<ErrorMessage :message="loginResource.error" />
						<!-- ghost, not solid: index.css paints every solid gray Button in the
						App Setting accent with !important; this one keeps Budget MIS's blue. -->
						<Button
							variant="ghost"
							:loading="loginResource.loading"
							type="submit"
							size="md"
							class="login-submit-btn group !bg-[#1E5FA8] !text-white hover:!bg-[#154784] active:!bg-[#154784]"
						>
							<span class="flex items-center justify-center gap-1.5">
								Sign In
								<LucideIcon
									name="arrow-right"
									class="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
								/>
							</span>
						</Button>

						<!-- SSO: only once an admin configures a Social Login Key
            (api/common.py get_social_login_providers). -->
						<template v-if="ssoProviders.length">
							<div class="flex items-center gap-3">
								<span class="h-px flex-1 bg-surface-gray-3" />
								<span class="text-xs text-ink-gray-4">or</span>
								<span class="h-px flex-1 bg-surface-gray-3" />
							</div>
							<div class="flex flex-col gap-2">
								<a
									v-for="provider in ssoProviders"
									:key="provider.name"
									:href="provider.auth_url"
									class="login-sso-btn flex select-none items-center justify-center gap-2 rounded-lg border border-outline-gray-2 bg-surface-white px-4 py-3 text-sm font-medium text-ink-gray-7"
								>
									<img
										v-if="provider.icon"
										:src="provider.icon"
										class="h-4 w-4"
										alt=""
									/>
									Sign in with {{ provider.provider_name }}
								</a>
							</div>
						</template>
					</form>
				</div>
			</div>
		</div>

		<Dialog v-model="showForgotPassword" :options="{ title: 'Reset Password' }">
			<template #body-content>
				<p class="mb-4 text-sm text-ink-gray-5">
					Enter your email and we'll send you a link to reset your password.
				</p>
				<FormControl
					type="text"
					label="Email"
					v-model="resetEmail"
					autocomplete="username"
					required
				/>
				<ErrorMessage class="mt-3" :message="resetError" />
				<p v-if="resetSent" class="mt-3 text-sm text-green-600 dark:text-green-400">
					If that email is registered with us, a reset link is on its way. Please check
					your inbox.
				</p>
			</template>
			<template #actions>
				<Button
					variant="solid"
					theme="gray"
					:loading="resetLoading"
					class="w-full"
					@click="submitForgotPassword"
				>
					Send reset link
				</Button>
			</template>
		</Dialog>
	</div>
</template>

<style scoped>
/* Respect the notch / home indicator (viewport-fit=cover is set in index.html). */
.login-shell {
	padding-top: env(safe-area-inset-top, 0px);
	padding-bottom: env(safe-area-inset-bottom, 0px);
}

/* One calm entrance: a short rise + fade, logo first. */
.login-step {
	opacity: 0;
	animation: login-rise 0.55s cubic-bezier(0.22, 1, 0.36, 1) var(--d, 280ms) forwards;
}
/* Logo: a soft spring pop, the first thing to land. */
.login-logo-in {
	opacity: 0;
	animation: login-pop 0.7s cubic-bezier(0.34, 1.4, 0.64, 1) forwards;
}
@keyframes login-pop {
	from {
		opacity: 0;
		transform: scale(0.85) translateY(6px);
	}
	to {
		opacity: 1;
		transform: scale(1) translateY(0);
	}
}

/* Ambient blobs */
.login-blob {
	position: absolute;
	border-radius: 9999px;
	filter: blur(70px);
	pointer-events: none;
	opacity: 0.55;
}
.login-blob-a {
	width: 22rem;
	height: 22rem;
	top: -6rem;
	right: -5rem;
	background: rgb(30 95 168 / 0.14);
	animation: login-drift 16s ease-in-out infinite;
}
.login-blob-b {
	width: 20rem;
	height: 20rem;
	bottom: -7rem;
	left: -6rem;
	background: rgb(251 146 60 / 0.12);
	animation: login-drift 20s ease-in-out -8s infinite;
}
@keyframes login-drift {
	0%,
	100% {
		transform: translate(0, 0) scale(1);
	}
	50% {
		transform: translate(-24px, 28px) scale(1.08);
	}
}

/* Floating finance icons */
.login-float {
	position: absolute;
	width: var(--s, 32px);
	height: var(--s, 32px);
	color: #1e5fa8;
	opacity: 0;
	pointer-events: none;
	animation: login-float-in 1s ease-out 0.4s forwards,
		login-float-drift var(--dur, 10s) ease-in-out var(--delay, 0s) infinite;
}
.login-float-glyph {
	display: block;
	font-size: var(--s);
	line-height: 1;
	font-weight: 700;
}
@keyframes login-float-in {
	to {
		opacity: 0.14;
	}
}
@keyframes login-float-drift {
	0%,
	100% {
		transform: translate(0, 0) rotate(-4deg);
	}
	50% {
		transform: translate(8px, -18px) rotate(6deg);
	}
}
:global([data-theme="dark"] .login-float) {
	color: #93c5fd;
}

/* While signing in, soften the form so the spinner on the button is the focus. */
.login-form {
	transition: opacity 200ms ease;
}
.login-busy {
	opacity: 0.7;
	pointer-events: none;
}
.login-field-in {
	opacity: 0;
	animation: login-rise 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

/* frappe-ui's text-size utilities carry their own weight, so a plain
font-bold loses to them; a dedicated class sidesteps the cascade fight. */
.login-app-name {
	font-weight: 700;
}

@keyframes login-rise {
	from {
		opacity: 0;
		transform: translateY(8px);
	}
	to {
		opacity: 1;
		transform: translateY(0);
	}
}

/* Press feedback on touch and mouse alike (:active), hover only where a
real pointer exists, so nothing sticks after a tap. */
:deep(.login-submit-btn),
.login-sso-btn {
	transition: transform 120ms cubic-bezier(0.22, 1, 0.36, 1), background-color 120ms ease;
}
:deep(.login-submit-btn:active),
.login-sso-btn:active {
	transform: scale(0.98);
}
@media (hover: hover) and (pointer: fine) {
	.login-sso-btn:hover {
		border-color: rgb(30 95 168 / 0.4);
	}
}

/* Invalid credentials: a short horizontal shake. */
.login-form-shake {
	animation: login-form-shake 0.4s ease-in-out;
}
@keyframes login-form-shake {
	10%,
	90% {
		transform: translateX(-1px);
	}
	20%,
	80% {
		transform: translateX(2px);
	}
	30%,
	50%,
	70% {
		transform: translateX(-4px);
	}
	40%,
	60% {
		transform: translateX(4px);
	}
}

@media (prefers-reduced-motion: reduce) {
	.login-step,
	.login-logo-in,
	.login-field-in {
		animation: none;
		opacity: 1;
	}
	.login-blob {
		animation: none;
	}
	.login-float {
		animation: none;
		opacity: 0.12;
	}
	.login-form-shake {
		animation: none;
	}
	:deep(.login-submit-btn:active),
	.login-sso-btn:active {
		transform: none;
	}
}
</style>

<script setup>
import { onMounted, ref, watch } from "vue";
import { FormControl, Button, ErrorMessage, Dialog, call } from "frappe-ui";
import LucideIcon from "@/components/LucideIcon.vue";
import ProgrammeFlow from "@/components/login/ProgrammeFlow.vue";
import { fetchV2 } from "@/composables/useApiV2";
import { loginResource } from "@/data/session";
import { appName, appLogo } from "@/data/branding";

const email = ref("");
const password = ref("");
const showPassword = ref(false);

const shake = ref(false);

// Background icons - childcare (the creche programme) mixed with funding (x/y are % of the page; the middle band is left
// clear for the form) - placement as in Budget MIS's login.
const floatingIcons = [
	{ name: "baby", x: "6%", y: "14%", size: 34, dur: 9, delay: 0 },
	{ name: "indian-rupee", x: "16%", y: "70%", size: 36, dur: 11, delay: -3 },
	{ name: "hand-coins", x: "9%", y: "42%", size: 30, dur: 10, delay: -5 },
	{ name: "chart-column", x: "86%", y: "62%", size: 36, dur: 12, delay: -2 },
	{ name: "blocks", x: "78%", y: "84%", size: 32, dur: 9, delay: -6 },
	{ name: "heart-handshake", x: "88%", y: "18%", size: 28, dur: 10, delay: -4 },
	{ name: "chart-pie", x: "74%", y: "8%", size: 30, dur: 13, delay: -7 },
	{ name: "sprout", x: "28%", y: "88%", size: 30, dur: 11, delay: -1, cls: "hidden sm:block" },
	{
		name: "house-heart",
		x: "24%",
		y: "8%",
		size: 28,
		dur: 12,
		delay: -8,
		cls: "hidden sm:block",
	},
];

// Wrong credentials read as a rejection: shake the form once.
watch(
	() => loginResource.error,
	(error) => {
		if (error) shake.value = true;
	}
);

function clearError() {
	loginResource.error = null;
}

const ssoProviders = ref([]);
onMounted(async () => {
	try {
		ssoProviders.value = await fetchV2(
			"creche_reports.api.common.get_social_login_providers",
			{
				redirect_to: "/creche-reports/dashboard",
			}
		);
	} catch (e) {
		ssoProviders.value = [];
	}
});

// Trimmed only at submit time, not on every keystroke - a pasted credential
// often carries a stray leading/trailing space, which Frappe's login
// compares byte-for-byte and silently rejects as wrong.
function submit() {
	loginResource.submit({ email: email.value.trim(), password: password.value.trim() });
}

const showForgotPassword = ref(false);
const resetEmail = ref("");
const resetError = ref(null);
const resetSent = ref(false);
const resetLoading = ref(false);

function openForgotPassword() {
	resetEmail.value = email.value;
	resetError.value = null;
	resetSent.value = false;
	showForgotPassword.value = true;
}

async function submitForgotPassword() {
	const user = resetEmail.value.trim();
	if (!user) return;
	resetLoading.value = true;
	resetError.value = null;
	resetSent.value = false;
	try {
		await call("frappe.core.doctype.user.user.reset_password", { user });
		resetSent.value = true;
	} catch (e) {
		resetError.value = e;
	} finally {
		resetLoading.value = false;
	}
}
</script>
