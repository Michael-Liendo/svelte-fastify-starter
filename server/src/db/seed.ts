import { resolve } from "node:path";
import { config } from "dotenv";

config({ path: resolve(process.cwd(), "../.env") });

import { createDb } from "./index.js";

async function seed() {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) throw new Error("DATABASE_URL no definida");

	const { client } = createDb(databaseUrl);

	console.log("Seed vacío — agrega tus datos aquí.");

	await client.end();
	process.exit(0);
}

seed().catch((err) => {
	console.error("Seed failed:", err);
	process.exit(1);
});
