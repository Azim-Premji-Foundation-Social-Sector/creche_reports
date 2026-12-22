<template>
	<div
		class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4 dark:border-gray-800 max-sm:mb-3 max-sm:border-b-0 max-sm:pb-0"
	>
		<!-- No description line under the header, by request: pages don't carry
    "fill in the details below..." style intro text anywhere in the app. -->
		<div class="min-w-0">
			<slot name="title" />
		</div>
		<div class="flex flex-wrap items-center justify-end gap-2">
			<slot name="actions" />
		</div>
	</div>
</template>
