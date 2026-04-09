// @ts-check
import { defineConfig, sessionDrivers } from 'astro/config';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import emdash, { local } from 'emdash/astro';
import { postgres, sqlite } from 'emdash/db';

import tailwindcss from '@tailwindcss/vite';

const configuredRuntimeEnv = process.env.EMDASH_RUNTIME_ENV?.toLowerCase();
const isExplicitProductionRuntime = configuredRuntimeEnv === 'production';
const isVercelRuntime = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
const isProductionRuntime = isVercelRuntime || isExplicitProductionRuntime;
const databaseUrl = process.env.DATABASE_URL?.trim();
const hasPostgresUrl = typeof databaseUrl === 'string' && databaseUrl.length > 0;
const databaseMode = process.env.EMDASH_DATABASE_MODE?.toLowerCase();
const forcePostgres = databaseMode === 'postgres';

if (isProductionRuntime && !hasPostgresUrl) {
	throw new Error(
		'Production runtime requires DATABASE_URL so EmDash data and sessions do not fall back to ephemeral local storage.',
	);
}

// Avoid accidentally pointing local dev at production/staging Postgres when envs are pulled.
// Default behavior:
// - Vercel runtime: use Postgres when DATABASE_URL exists
// - Explicit production mode: use Postgres when DATABASE_URL exists
// - Local runtime: use SQLite unless EMDASH_DATABASE_MODE=postgres
const shouldUsePostgres = hasPostgresUrl && (isProductionRuntime || forcePostgres);

const emdashDatabase = shouldUsePostgres
	? postgres({
		connectionString: databaseUrl,
		ssl: true,
	})
	: sqlite({ url: isVercelRuntime ? 'file:/tmp/emdash-data.db' : 'file:./data.db' });

const emdashUploadDirectory = isVercelRuntime ? '/tmp/emdash-uploads' : './uploads';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: vercel(),
  session: {
		driver: shouldUsePostgres
		? {
				entrypoint: new URL('./src/lib/session/postgres-session-driver.mjs', import.meta.url),
				config: {
					tableName: 'astro_session',
				},
		  }
		: sessionDrivers.fs({
				base: isVercelRuntime ? '/tmp/astro-session' : './.astro/session',
		  }),
    cookie: {
      name: 'emdash-session',
      path: '/',
      sameSite: 'lax',
      secure: isProductionRuntime,
    },
  },
  integrations: [
    react(),
    emdash({
      database: emdashDatabase,
      storage: local({
        directory: emdashUploadDirectory,
        baseUrl: '/_emdash/api/media/file',
      }),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
