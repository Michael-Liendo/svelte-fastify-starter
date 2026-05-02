import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { createDb } from "../db/index.js";

/**
 * Plugin que registra Drizzle como decorator `fastify.db`.
 * Se envuelve con fastify-plugin para que sea accesible en toda la app
 * (no encapsulado dentro de un scope).
 */
const dbPlugin: FastifyPluginAsync = async (fastify) => {
	const { db, client } = createDb(fastify.config.DATABASE_URL);

	fastify.decorate("db", db);

	fastify.addHook("onClose", async () => {
		await client.end();
		fastify.log.info("Conexion a base de datos cerrada");
	});
};

export default fp(dbPlugin, {
	name: "db",
	dependencies: ["@fastify/env"],
});
