#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const adminFilePath = path.join(__dirname, '..', 'node_modules', '@emdash-cms', 'admin', 'dist', 'index.js');
const manifestFilePath = path.join(
	__dirname,
	'..',
	'node_modules',
	'emdash',
	'src',
	'astro',
	'routes',
	'api',
	'manifest.ts',
);

if (!fs.existsSync(adminFilePath)) {
	console.log('[patch-emdash-admin] Skip: admin bundle not found');
	process.exit(0);
}

let source = fs.readFileSync(adminFilePath, 'utf8');
let adminChanged = false;
let manifestChanged = false;

const invalidateBlock = `\t\tonSuccess: () => {\n\t\t\tsetLastAutosaveAt(/* @__PURE__ */ new Date());\n\t\t\tqueryClient.invalidateQueries({ queryKey: [\n\t\t\t\t"content",\n\t\t\t\tcollection,\n\t\t\t\tid\n\t\t\t] });\n\t\t},`;

const invalidateReplacement = `\t\tonSuccess: () => {\n\t\t\tsetLastAutosaveAt(/* @__PURE__ */ new Date());\n\t\t},`;

if (source.includes(invalidateBlock)) {
	source = source.replace(invalidateBlock, invalidateReplacement);
	adminChanged = true;
}

const depsBlock = `\t}, [\n\t\titem?.updatedAt,\n\t\titemDataString,\n\t\titem?.slug,\n\t\titem?.status\n\t]);`;

const depsReplacement = `\t}, [\n\t\titemDataString,\n\t\titem?.slug,\n\t\titem?.status\n\t]);`;

if (source.includes(depsBlock)) {
	source = source.replace(depsBlock, depsReplacement);
	adminChanged = true;
}

const oauthProvidersFunctionRegex = /function getConfiguredOAuthProviders\([^)]*\) \{[\s\S]*?\n\}/;
const oauthProvidersFunction = `function getConfiguredOAuthProviders(manifest) {
	const providers = manifest?.oauthProviders;
	if (!providers || typeof providers !== "object") {
		return [];
	}
	return OAUTH_PROVIDERS.filter((provider) => providers[provider.id] === true);
}`;

if (oauthProvidersFunctionRegex.test(source)) {
	source = source.replace(oauthProvidersFunctionRegex, oauthProvidersFunction);
	adminChanged = true;
} else if (source.includes('const OAUTH_PROVIDERS = [{')) {
	const anchor = 'const OAUTH_PROVIDERS = [{';
	const insertPos = source.indexOf(anchor);
	const nextFnPos = source.indexOf('function MagicLinkForm', insertPos);
	if (insertPos !== -1 && nextFnPos !== -1) {
		const before = source.slice(0, nextFnPos);
		const after = source.slice(nextFnPos);
		source = `${before}${oauthProvidersFunction}\n${after}`;
		adminChanged = true;
	}
}

const oauthMapBlock = `\t\t\t\t\t\t\tchildren: OAUTH_PROVIDERS.map((provider) => /* @__PURE__ */ jsxs(Button, {`;
const oauthMapReplacement = `\t\t\t\t\t\t\tchildren: getConfiguredOAuthProviders(manifest).map((provider) => /* @__PURE__ */ jsxs(Button, {`;

if (source.includes(oauthMapBlock)) {
	source = source.replace(oauthMapBlock, oauthMapReplacement);
	adminChanged = true;
}

if (adminChanged) {
	fs.writeFileSync(adminFilePath, source, 'utf8');
	console.log('[patch-emdash-admin] Patched admin bundle (autosave + oauth provider visibility)');
} else {
	console.log('[patch-emdash-admin] Admin bundle: no changes needed (already patched or upstream changed)');
}

if (fs.existsSync(manifestFilePath)) {
	let manifestSource = fs.readFileSync(manifestFilePath, 'utf8');

	const helperFn = `function getOAuthProviderAvailability(env: Record<string, unknown>): { google: boolean; github: boolean } {
	const get = (...keys: string[]): string | undefined => {
		for (const key of keys) {
			const value = env[key];
			if (typeof value === "string" && value) {
				return value;
			}
		}
		return undefined;
	};

	const google = Boolean(
		get("EMDASH_OAUTH_GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_ID") &&
			get("EMDASH_OAUTH_GOOGLE_CLIENT_SECRET", "GOOGLE_CLIENT_SECRET"),
	);
	const github = Boolean(
		get("EMDASH_OAUTH_GITHUB_CLIENT_ID", "GITHUB_CLIENT_ID") &&
			get("EMDASH_OAUTH_GITHUB_CLIENT_SECRET", "GITHUB_CLIENT_SECRET"),
	);

	return { google, github };
}`;

	if (!manifestSource.includes('function getOAuthProviderAvailability(')) {
		const prerenderMarker = 'export const prerender = false;';
		if (manifestSource.includes(prerenderMarker)) {
			manifestSource = manifestSource.replace(
				prerenderMarker,
				`${prerenderMarker}\n\n${helperFn}`,
			);
			manifestChanged = true;
		}
	}

	const localsEnvBlock = `\tconst { emdashManifest, emdash } = locals;`;
	const localsEnvReplacement = `\tconst { emdashManifest, emdash } = locals;\n\n\t// eslint-disable-next-line typescript-eslint(no-unsafe-type-assertion) -- runtime env is adapter injected and optional\n\tconst runtimeLocals = locals as unknown as { runtime?: { env?: Record<string, unknown> } };\n\t// eslint-disable-next-line typescript-eslint(no-unsafe-type-assertion) -- import.meta.env is typed, but helper accepts a simple record\n\tconst env = runtimeLocals.runtime?.env ?? (import.meta.env as Record<string, unknown>);\n\tconst oauthProviders = getOAuthProviderAvailability(env);`;

	if (manifestSource.includes(localsEnvBlock) && !manifestSource.includes('const oauthProviders = getOAuthProviderAvailability(env);')) {
		manifestSource = manifestSource.replace(localsEnvBlock, localsEnvReplacement);
		manifestChanged = true;
	}

	if (manifestSource.includes('signupEnabled,') && !manifestSource.includes('oauthProviders,')) {
		manifestSource = manifestSource.replace('signupEnabled,', 'signupEnabled,\n\t\t\t\toauthProviders,');
		manifestChanged = true;
	}

	if (manifestChanged) {
		fs.writeFileSync(manifestFilePath, manifestSource, 'utf8');
		console.log('[patch-emdash-admin] Patched EmDash manifest route (oauth provider availability)');
	} else {
		console.log('[patch-emdash-admin] EmDash manifest route: no changes needed');
	}
}
