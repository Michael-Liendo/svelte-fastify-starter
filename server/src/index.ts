import { resolve } from "node:path";
import { config } from "dotenv";

config({ path: resolve(process.cwd(), "../.env") });

import { buildApp } from "./app.js";

async function start() {
	const app = await buildApp();

	try {
		const port = app.config.PORT;
		const host = app.config.HOST;

		await app.listen({ port, host });
		app.log.info(`Servidor corriendo en http://${host}:${port}`);
		app.log.info(`Documentacion disponible en http://${host}:${port}/docs`);
	} catch (err) {
		app.log.error(err);
		process.exit(1);
	}
}

start();
