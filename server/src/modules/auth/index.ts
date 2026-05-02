import type { FastifyPluginAsync } from "fastify";
import { authRoutes } from "./routes.js";

const authModule: FastifyPluginAsync = async (fastify) => {
	fastify.register(authRoutes);
};

export default authModule;
