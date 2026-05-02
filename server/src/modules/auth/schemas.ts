const userResponseProperties = {
	id: { type: "string", format: "uuid" },
	email: { type: "string" },
	name: { type: "string" },
	role: { type: "string" },
	phone: { type: "string", nullable: true },
	avatarUrl: { type: "string", nullable: true },
	emailVerified: { type: "boolean" },
	createdAt: { type: "string" },
} as const;

export const loginSchema = {
	body: {
		type: "object",
		required: ["email", "password"],
		properties: {
			email: { type: "string", format: "email" },
			password: { type: "string", minLength: 8 },
		},
		additionalProperties: false,
	},
	response: {
		200: {
			type: "object",
			properties: { user: { type: "object", properties: userResponseProperties } },
		},
	},
} as const;

export const registerSchema = {
	body: {
		type: "object",
		required: ["email", "password", "name"],
		properties: {
			email: { type: "string", format: "email" },
			password: { type: "string", minLength: 8 },
			name: { type: "string", minLength: 2, maxLength: 255 },
			phone: { type: "string", maxLength: 20 },
		},
		additionalProperties: false,
	},
	response: {
		201: {
			type: "object",
			properties: { user: { type: "object", properties: userResponseProperties } },
		},
	},
} as const;

export const logoutSchema = {
	response: { 200: { type: "object", properties: { message: { type: "string" } } } },
} as const;

export const meSchema = {
	response: {
		200: {
			type: "object",
			properties: {
				user: {
					type: "object",
					properties: { ...userResponseProperties, hasPassword: { type: "boolean" } },
				},
			},
		},
	},
} as const;

export const deleteAccountSchema = {
	body: {
		type: "object",
		properties: { password: { type: "string", minLength: 8 } },
		additionalProperties: false,
	},
	response: { 200: { type: "object", properties: { message: { type: "string" } } } },
} as const;

export const setPasswordSchema = {
	body: {
		type: "object",
		required: ["newPassword"],
		properties: {
			currentPassword: { type: "string", minLength: 1 },
			newPassword: { type: "string", minLength: 6 },
		},
		additionalProperties: false,
	},
	response: { 200: { type: "object", properties: { message: { type: "string" } } } },
} as const;

export const forgotPasswordSchema = {
	body: {
		type: "object",
		required: ["email"],
		properties: { email: { type: "string", format: "email" } },
		additionalProperties: false,
	},
	response: { 200: { type: "object", properties: { message: { type: "string" } } } },
} as const;

export const resetPasswordSchema = {
	body: {
		type: "object",
		required: ["email", "token", "newPassword"],
		properties: {
			email: { type: "string", format: "email" },
			token: { type: "string", minLength: 1 },
			newPassword: { type: "string", minLength: 8 },
		},
		additionalProperties: false,
	},
	response: { 200: { type: "object", properties: { message: { type: "string" } } } },
} as const;

export const verifyEmailSchema = {
	body: {
		type: "object",
		required: ["email", "token"],
		properties: {
			email: { type: "string", format: "email" },
			token: { type: "string", minLength: 1 },
		},
		additionalProperties: false,
	},
	response: { 200: { type: "object", properties: { message: { type: "string" } } } },
} as const;

export const resendVerificationSchema = {
	response: { 200: { type: "object", properties: { message: { type: "string" } } } },
} as const;
