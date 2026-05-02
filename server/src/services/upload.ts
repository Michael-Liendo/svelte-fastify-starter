import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface UploadConfig {
	accountId: string;
	accessKeyId: string;
	secretAccessKey: string;
	bucketName: string;
	publicUrl: string;
}

/**
 * Servicio de upload para Cloudflare R2 (compatible con S3 API).
 * Genera presigned URLs para upload directo desde el browser,
 * elimina objetos y construye URLs publicas.
 *
 * Si no se proporcionan credenciales, opera en modo mock.
 */
export class UploadService {
	private s3: S3Client | null;
	private bucketName: string;
	private publicUrl: string;
	private isMock: boolean;
	private logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };

	constructor(
		config: UploadConfig | null,
		logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void },
	) {
		this.logger = logger;

		if (config?.accountId && config.accessKeyId && config.secretAccessKey) {
			this.s3 = new S3Client({
				region: "auto",
				endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
				credentials: {
					accessKeyId: config.accessKeyId,
					secretAccessKey: config.secretAccessKey,
				},
				// R2 no soporta checksums de AWS SDK v3 — deshabilitarlos para evitar
				// que la URL firmada incluya x-amz-checksum-crc32 con valor vacío.
				requestChecksumCalculation: "WHEN_REQUIRED",
				responseChecksumValidation: "WHEN_REQUIRED",
			});
			this.bucketName = config.bucketName;
			this.publicUrl = config.publicUrl;
			this.isMock = false;
		} else {
			this.s3 = null;
			this.bucketName = "mock-bucket";
			this.publicUrl = "http://localhost:3000/mock-uploads";
			this.isMock = true;
			this.logger.warn("UploadService: Sin credenciales R2, operando en modo mock (URLs falsas)");
		}
	}

	/**
	 * Genera una presigned PUT URL para subir un archivo directamente a R2.
	 * @param key - Ruta/clave del objeto en el bucket
	 * @param contentType - MIME type del archivo
	 * @param fileSizeBytes - Tamaño exacto del archivo en bytes (validado antes de llamar)
	 * @returns Presigned URL con expiracion de 15 minutos
	 */
	async generatePresignedUrl(
		key: string,
		contentType: string,
		fileSizeBytes: number,
	): Promise<string> {
		if (this.isMock) {
			this.logger.info(
				{ key, contentType, fileSizeBytes },
				"UploadService [MOCK]: presigned URL generada (fake)",
			);
			return `${this.publicUrl}/${key}?mock=true&expires=900`;
		}

		const command = new PutObjectCommand({
			Bucket: this.bucketName,
			Key: key,
			ContentType: contentType,
			ContentLength: fileSizeBytes, // Tamaño real del archivo, validado previamente
		});

		const url = await getSignedUrl(this.s3!, command, { expiresIn: 900 });
		return url;
	}

	/**
	 * Elimina un archivo de R2.
	 * @param key - Ruta/clave del objeto en el bucket
	 */
	async deleteObject(key: string): Promise<void> {
		if (this.isMock) {
			this.logger.info({ key }, "UploadService [MOCK]: objeto eliminado (fake)");
			return;
		}

		const command = new DeleteObjectCommand({
			Bucket: this.bucketName,
			Key: key,
		});

		await this.s3!.send(command);
	}

	/**
	 * Sube un buffer directamente a R2 (sin presigned URL).
	 * Usado para uploads server-side como imagenes generadas por IA.
	 * @param key - Ruta/clave del objeto en el bucket
	 * @param buffer - Contenido del archivo
	 * @param contentType - MIME type del archivo
	 * @returns URL publica del archivo subido
	 */
	async uploadBuffer(key: string, buffer: Buffer, contentType: string): Promise<string> {
		if (this.isMock) {
			this.logger.info(
				{ key, contentType, size: buffer.length },
				"UploadService [MOCK]: buffer subido (fake)",
			);
			return `${this.publicUrl}/${key}`;
		}

		const command = new PutObjectCommand({
			Bucket: this.bucketName,
			Key: key,
			Body: buffer,
			ContentType: contentType,
		});

		await this.s3!.send(command);
		return `${this.publicUrl}/${key}`;
	}

	/**
	 * Retorna la URL publica de un archivo en R2.
	 * @param key - Ruta/clave del objeto en el bucket
	 */
	getPublicUrl(key: string): string {
		return `${this.publicUrl}/${key}`;
	}
}
