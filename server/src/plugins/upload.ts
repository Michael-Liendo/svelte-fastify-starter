import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { UploadService } from "../services/upload.js";

/**
 * Plugin que registra el UploadService como decorator `fastify.upload`.
 * Se envuelve con fastify-plugin para que sea accesible en toda la app.
 *
 * Si no hay credenciales R2 configuradas, el servicio opera en modo mock
 * (solo loguea en consola, retorna URLs falsas para dev local).
 */
const uploadPlugin: FastifyPluginAsync = async (fastify) => {
	const accountId = fastify.config.R2_ACCOUNT_ID;
	const accessKeyId = fastify.config.R2_ACCESS_KEY_ID;
	const secretAccessKey = fastify.config.R2_SECRET_ACCESS_KEY;
	const bucketName = fastify.config.R2_BUCKET_NAME;
	const publicUrl = fastify.config.R2_PUBLIC_URL;

	const hasCredentials = accountId && accessKeyId && secretAccessKey;

	const uploadService = new UploadService(
		hasCredentials ? { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl } : null,
		fastify.log,
	);

	fastify.decorate("upload", uploadService);
};

export default fp(uploadPlugin, {
	name: "upload",
	dependencies: ["@fastify/env"],
});
