import type { Database } from "../db/index.js";
import type { EmailService } from "../services/email.js";
import type { ExchangeRateService } from "../services/exchange-rate.js";
import type { GeminiService } from "../services/gemini.js";
import type { TourProcessorProvider } from "../services/tour-processor.js";
import type { UploadService } from "../services/upload.js";

declare module "fastify" {
	interface FastifyInstance {
		db: Database;
		email: EmailService;
		exchangeRate: ExchangeRateService;
		upload: UploadService;
		gemini: GeminiService;
		tourProcessor: TourProcessorProvider;
		config: {
			DATABASE_URL: string;
			PORT: number;
			HOST: string;
			CLIENT_URL: string;
			SERVER_URL: string;
			NODE_ENV: string;
			GOOGLE_CLIENT_ID: string;
			GOOGLE_CLIENT_SECRET: string;
			RESEND_API_KEY: string;
			EMAIL_FROM: string;
			R2_ACCOUNT_ID: string;
			R2_ACCESS_KEY_ID: string;
			R2_SECRET_ACCESS_KEY: string;
			R2_BUCKET_NAME: string;
			R2_PUBLIC_URL: string;
			TOUR_PIPELINE_WEBHOOK_SECRET: string;
			LUMA_API_KEY: string;
			TOUR_PROCESSOR_PROVIDER: string;
			GEMINI_API_KEY: string;
		};
	}

	interface FastifyRequest {
		user?: {
			id: string;
			email: string;
			name: string;
			role: string;
		};
	}
}
