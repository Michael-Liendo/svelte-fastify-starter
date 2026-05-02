import * as schema from "@starter/shared/schemas/index.js";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";

// biome-ignore lint/complexity/noBannedTypes: Sql<{}> is the type signature from postgres.js
export type Database = PostgresJsDatabase<typeof schema> & { $client: Sql<{}> };

export function createDb(connectionString: string) {
	const client = postgres(connectionString, {
		max: 10,
		idle_timeout: 20,
		connect_timeout: 10,
	});

	const db = drizzle(client, { schema }) as Database;

	return { db, client };
}
