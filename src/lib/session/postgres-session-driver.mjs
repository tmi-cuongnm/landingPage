import db0Driver from 'unstorage/drivers/db0';
import { createDatabase } from 'db0';
import postgresql from 'db0/connectors/postgresql';

export default function createPostgresSessionDriver(opts = {}) {
	const databaseUrl = process.env.DATABASE_URL?.trim();

	if (!databaseUrl) {
		throw new Error(
			'Session driver requires DATABASE_URL in production runtime. Set DATABASE_URL on Vercel environment variables.',
		);
	}

	return db0Driver({
		database: createDatabase(
			postgresql({
				url: databaseUrl,
			}),
		),
		tableName: opts.tableName ?? 'astro_session',
	});
}
