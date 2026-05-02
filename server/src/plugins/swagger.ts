import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import type { FastifyPluginAsync } from "fastify";

const swaggerPlugin: FastifyPluginAsync = async (fastify) => {
	await fastify.register(swagger, {
		openapi: {
			openapi: "3.1.0",
			info: {
				title: "Visitalo API",
				description: "API para la plataforma inmobiliaria Visitalo.app",
				version: "1.0.0",
			},
			servers: [
				{
					url: "http://localhost:3000",
					description: "Servidor de desarrollo",
				},
			],
			tags: [
				{ name: "Auth", description: "Autenticacion y sesiones" },
				{ name: "Properties", description: "Gestion de propiedades" },
				{ name: "Visits", description: "Solicitudes de visita" },
				{ name: "Qualification", description: "Pre-calificacion de compradores" },
				{ name: "Notifications", description: "Notificaciones" },
			],
		},
	});

	await fastify.register(swaggerUi, {
		routePrefix: "/docs",
		uiConfig: {
			docExpansion: "list",
			deepLinking: true,
		},
	});
};

export default swaggerPlugin;
