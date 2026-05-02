import fastifyEnv from "@fastify/env";
import fp from "fastify-plugin";

const envSchema = {
	type: "object",
	required: ["DATABASE_URL"],
	properties: {
		DATABASE_URL: { type: "string" },
		PORT: { type: "number", default: 3000 },
		HOST: { type: "string", default: "0.0.0.0" },
		CLIENT_URL: { type: "string", default: "http://localhost:5173" },
		SERVER_URL: { type: "string", default: "http://localhost:3000" },
		NODE_ENV: { type: "string", default: "development" },
		GOOGLE_CLIENT_ID: { type: "string", default: "" },
		GOOGLE_CLIENT_SECRET: { type: "string", default: "" },
		RESEND_API_KEY: { type: "string", default: "" },
		EMAIL_FROM: { type: "string", default: "App <noreply@example.com>" },
		R2_ACCOUNT_ID: { type: "string", default: "" },
		R2_ACCESS_KEY_ID: { type: "string", default: "" },
		R2_SECRET_ACCESS_KEY: { type: "string", default: "" },
		R2_BUCKET_NAME: { type: "string", default: "app-uploads" },
		R2_PUBLIC_URL: { type: "string", default: "" },
	},
} as const;

export default fp(async (fastify) => {
	await fastify.register(fastifyEnv, {
		confKey: "config",
		schema: envSchema,
		dotenv: false,
	});
});
