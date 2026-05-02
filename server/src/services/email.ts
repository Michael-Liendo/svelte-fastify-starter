import { Resend } from "resend";

/**
 * Genera el layout base HTML para todos los emails de Visitalo.
 * Brand colors: Navy (#0F1B2D), Teal (#00B4A6), White background.
 */
function emailLayout(content: string): string {
	return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Visitalo.app</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">

<!-- Header -->
<tr>
<td style="background-color:#0F1B2D;padding:24px 32px;text-align:center;">
<span style="font-size:24px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">visitalo.app</span>
</td>
</tr>

<!-- Body -->
<tr>
<td style="padding:32px;">
${content}
</td>
</tr>

<!-- Footer -->
<tr>
<td style="background-color:#f9fafb;padding:20px 32px;text-align:center;border-top:1px solid #e5e7eb;">
<p style="margin:0;font-size:13px;color:#6b7280;">Visitalo.app &mdash; Recorre antes de visitar</p>
<p style="margin:4px 0 0;font-size:12px;color:#9ca3af;">Este email fue enviado porque tienes una cuenta en visitalo.app</p>
</td>
</tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

/**
 * Genera un boton CTA con estilo Teal.
 */
function ctaButton(text: string, url: string): string {
	return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
<tr>
<td style="background-color:#00B4A6;border-radius:8px;padding:12px 28px;">
<a href="${url}" style="color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;display:inline-block;">${text}</a>
</td>
</tr>
</table>`;
}

function heading(text: string): string {
	return `<h1 style="margin:0 0 16px;font-size:22px;font-weight:700;color:#0F1B2D;">${text}</h1>`;
}

function paragraph(text: string): string {
	return `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#374151;">${text}</p>`;
}

function highlight(label: string, value: string): string {
	return `<p style="margin:0 0 8px;font-size:14px;color:#374151;"><strong style="color:#0F1B2D;">${label}:</strong> ${value}</p>`;
}

interface SendResult {
	success: boolean;
	id?: string;
	error?: string;
}

/**
 * Servicio de email usando Resend.
 * Si no se proporciona API key, opera en modo mock (solo loguea).
 */
export class EmailService {
	private resend: Resend | null;
	private from: string;
	private logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
	private isMock: boolean;

	constructor(
		apiKey: string | undefined,
		from: string,
		logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void },
	) {
		this.from = from;
		this.logger = logger;

		if (apiKey) {
			this.resend = new Resend(apiKey);
			this.isMock = false;
		} else {
			this.resend = null;
			this.isMock = true;
			this.logger.warn("EmailService: No RESEND_API_KEY, operando en modo mock (console.log)");
		}
	}

	/**
	 * Envio generico de email.
	 */
	async send(to: string, subject: string, html: string): Promise<SendResult> {
		if (this.isMock) {
			this.logger.info({ to, subject }, "EmailService [MOCK]: email no enviado (sin API key)");
			return { success: true, id: "mock" };
		}

		try {
			const { data, error } = await this.resend!.emails.send({
				from: this.from,
				to,
				subject,
				html,
			});

			if (error) {
				this.logger.warn({ to, subject, error }, "EmailService: error al enviar email");
				return { success: false, error: error.message };
			}

			this.logger.info({ to, subject, id: data?.id }, "EmailService: email enviado");
			return { success: true, id: data?.id };
		} catch (err) {
			const message = err instanceof Error ? err.message : "Error desconocido";
			this.logger.warn({ to, subject, err }, "EmailService: excepcion al enviar email");
			return { success: false, error: message };
		}
	}

	// -- Emails de notificacion --

	async sendVisitRequest(
		agentEmail: string,
		agentName: string,
		buyerName: string,
		propertyTitle: string,
		buyerScore: number,
	): Promise<SendResult> {
		const html = emailLayout(
			heading("Tienes una nueva solicitud de visita") +
				paragraph(
					`Hola ${agentName}, <strong>${buyerName}</strong> quiere visitar una de tus propiedades.`,
				) +
				highlight("Propiedad", propertyTitle) +
				highlight("Score del comprador", String(buyerScore)) +
				paragraph("Revisa la solicitud en tu panel para aceptarla o rechazarla.") +
				ctaButton("Ver solicitud", "https://visitalo.app/dashboard/visits"),
		);

		return this.send(agentEmail, `Nueva solicitud de visita - ${propertyTitle}`, html);
	}

	async sendVisitAccepted(
		buyerEmail: string,
		buyerName: string,
		propertyTitle: string,
		date: string,
		time: string,
	): Promise<SendResult> {
		const html = emailLayout(
			heading("Tu visita fue aceptada") +
				paragraph(`Hola ${buyerName}, buenas noticias. Tu solicitud de visita fue aprobada.`) +
				highlight("Propiedad", propertyTitle) +
				highlight("Fecha", date) +
				highlight("Hora", time) +
				paragraph("Preparate para conocer la propiedad. El agente te estara esperando.") +
				ctaButton("Ver detalles", "https://visitalo.app/dashboard/visits"),
		);

		return this.send(buyerEmail, `Visita confirmada - ${propertyTitle}`, html);
	}

	async sendVisitRejected(
		buyerEmail: string,
		buyerName: string,
		propertyTitle: string,
		reason?: string,
	): Promise<SendResult> {
		const reasonText = reason ? paragraph(`<strong>Motivo:</strong> ${reason}`) : "";

		const html = emailLayout(
			heading("Tu solicitud de visita no fue aceptada") +
				paragraph(
					`Hola ${buyerName}, lamentablemente tu solicitud de visita no fue aprobada en esta oportunidad.`,
				) +
				highlight("Propiedad", propertyTitle) +
				reasonText +
				paragraph("Puedes explorar otras propiedades disponibles en la plataforma.") +
				ctaButton("Ver propiedades", "https://visitalo.app/properties"),
		);

		return this.send(buyerEmail, `Solicitud no aceptada - ${propertyTitle}`, html);
	}

	async sendTourReady(
		agentEmail: string,
		agentName: string,
		propertyTitle: string,
	): Promise<SendResult> {
		const html = emailLayout(
			heading("Tu tour 3D esta listo") +
				paragraph(
					`Hola ${agentName}, el tour virtual de tu propiedad ya esta disponible para los compradores.`,
				) +
				highlight("Propiedad", propertyTitle) +
				paragraph(
					"Los compradores ahora pueden recorrer la propiedad virtualmente antes de agendar una visita presencial.",
				) +
				ctaButton("Ver tour", "https://visitalo.app/dashboard/properties"),
		);

		return this.send(agentEmail, `Tour 3D listo - ${propertyTitle}`, html);
	}

	async sendHotLead(
		agentEmail: string,
		agentName: string,
		buyerName: string,
		propertyTitle: string,
		score: number,
	): Promise<SendResult> {
		const html = emailLayout(
			heading("Tienes un lead caliente") +
				paragraph(
					`Hola ${agentName}, un comprador con alto interes esta interesado en tu propiedad.`,
				) +
				highlight("Comprador", buyerName) +
				highlight("Propiedad", propertyTitle) +
				highlight("Score", String(score)) +
				paragraph("Te recomendamos contactarlo lo antes posible para maximizar la oportunidad.") +
				ctaButton("Ver lead", "https://visitalo.app/dashboard/leads"),
		);

		return this.send(agentEmail, `Lead caliente - ${buyerName} (${propertyTitle})`, html);
	}

	async sendVisitReminder(
		email: string,
		name: string,
		propertyTitle: string,
		date: string,
		time: string,
		role: "buyer" | "agent",
	): Promise<SendResult> {
		const intro =
			role === "buyer"
				? `Hola ${name}, te recordamos que mañana tienes una visita agendada.`
				: `Hola ${name}, te recordamos que mañana tienes una visita con un comprador.`;
		const tip =
			role === "buyer"
				? "Llega puntual y prepara tus preguntas para aprovechar al maximo la visita."
				: "Asegurate de que la propiedad este lista para recibir al comprador.";
		const link =
			role === "buyer"
				? "https://visitalo.app/dashboard/comprador/visitas"
				: "https://visitalo.app/dashboard/agente/agenda";

		const html = emailLayout(
			heading("Recordatorio de visita") +
				paragraph(intro) +
				highlight("Propiedad", propertyTitle) +
				highlight("Fecha", date) +
				highlight("Hora", time) +
				paragraph(tip) +
				ctaButton("Ver detalles", link),
		);

		return this.send(email, `Recordatorio: visita mañana - ${propertyTitle}`, html);
	}

	async sendWelcome(email: string, name: string): Promise<SendResult> {
		const html = emailLayout(
			heading("Bienvenido a Visitalo") +
				paragraph(`Hola ${name}, nos alegra tenerte en la plataforma.`) +
				paragraph(
					"Con Visitalo puedes recorrer propiedades virtualmente antes de visitarlas en persona. Ahorra tiempo y encuentra tu proximo hogar de forma inteligente.",
				) +
				ctaButton("Explorar propiedades", "https://visitalo.app/properties"),
		);

		return this.send(email, "Bienvenido a Visitalo.app", html);
	}

	async sendEmailVerification(email: string, name: string, token: string): Promise<SendResult> {
		const verifyUrl = `https://visitalo.app/auth/verificar?token=${token}&email=${encodeURIComponent(email)}`;

		const html = emailLayout(
			heading("Verifica tu email") +
				paragraph(`Hola ${name}, necesitamos verificar tu direccion de correo electronico.`) +
				paragraph("Haz clic en el boton de abajo para completar la verificacion.") +
				ctaButton("Verificar email", verifyUrl) +
				paragraph("Si el boton no funciona, copia y pega esta URL en tu navegador:") +
				`<p style="margin:0 0 12px;font-size:13px;color:#6b7280;word-break:break-all;">${verifyUrl}</p>`,
		);

		return this.send(email, "Verifica tu email - Visitalo.app", html);
	}

	async sendAlertDigest(
		email: string,
		name: string,
		matchedProperties: Array<{
			id: string;
			slug: string;
			title: string;
			zone: string;
			priceUsd: string;
			bedrooms: number | null;
			propertyType: string;
			operationType: string;
			weather?: string;
		}>,
		alertCriteria: {
			zones?: string[] | null;
			propertyType?: string | null;
			operationType?: string | null;
		},
	): Promise<SendResult> {
		const limitedProperties = matchedProperties.slice(0, 10);

		const criteriaLines: string[] = [];
		if (alertCriteria.operationType) {
			criteriaLines.push(alertCriteria.operationType === "sale" ? "Venta" : "Alquiler");
		}
		if (alertCriteria.propertyType) {
			criteriaLines.push(alertCriteria.propertyType);
		}
		if (alertCriteria.zones?.length) {
			criteriaLines.push(alertCriteria.zones.join(", "));
		}

		const criteriaText = criteriaLines.length > 0 ? criteriaLines.join(" · ") : "tus criterios";

		const propertyCards = limitedProperties
			.map((p) => {
				const bedroomsText = p.bedrooms != null ? `${p.bedrooms} hab.` : "";
				const priceFormatted = Number(p.priceUsd).toLocaleString("en-US");
				const detailParts = [p.zone, bedroomsText].filter(Boolean).join(" · ");
				const weatherLine = p.weather
					? `<p style="margin:0 0 8px;font-size:12px;color:#6b7280;">\u{1F321} ${p.weather}</p>`
					: "";

				return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
<tr>
<td style="padding:16px;">
<p style="margin:0 0 4px;font-size:16px;font-weight:600;color:#0F1B2D;">${p.title}</p>
<p style="margin:0 0 8px;font-size:13px;color:#6b7280;">${detailParts}</p>
${weatherLine}<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="background-color:#00B4A6;border-radius:4px;padding:2px 10px;">
<span style="font-size:14px;font-weight:700;color:#ffffff;">$${priceFormatted}</span>
</td>
<td style="padding-left:12px;">
<a href="https://visitalo.app/propiedades/${p.slug}" style="font-size:13px;font-weight:600;color:#00B4A6;text-decoration:none;">Ver propiedad &rarr;</a>
</td>
</tr></table>
</td>
</tr>
</table>`;
			})
			.join("");

		const html = emailLayout(
			heading(
				`Encontramos ${limitedProperties.length} propiedad${limitedProperties.length === 1 ? "" : "es"} para ti`,
			) +
				paragraph(
					`Hola ${name}, tenemos buenas noticias. Hay nuevas propiedades que coinciden con tu alerta (<strong>${criteriaText}</strong>).`,
				) +
				propertyCards +
				ctaButton("Ver todas las propiedades", "https://visitalo.app/propiedades") +
				paragraph("Puedes ajustar tus alertas en cualquier momento desde tu panel."),
		);

		return this.send(email, "Propiedades que coinciden con tu alerta - Visitalo.app", html);
	}

	async sendSupportTicketReceived(
		userEmail: string,
		userName: string,
		subject: string,
		ticketId: string,
	): Promise<SendResult> {
		const html = emailLayout(
			heading("Recibimos tu solicitud de soporte") +
				paragraph(
					`Hola ${userName}, hemos recibido tu ticket y nuestro equipo lo revisara lo antes posible.`,
				) +
				highlight("Asunto", subject) +
				highlight("Ticket", ticketId) +
				paragraph("Te notificaremos cuando tengamos una respuesta.") +
				ctaButton("Ver mi ticket", `https://visitalo.app/dashboard/soporte/${ticketId}`),
		);

		return this.send(userEmail, `Ticket recibido - ${subject}`, html);
	}

	async sendSupportTicketReplied(
		userEmail: string,
		userName: string,
		subject: string,
		ticketId: string,
	): Promise<SendResult> {
		const html = emailLayout(
			heading("Nueva respuesta en tu ticket de soporte") +
				paragraph(`Hola ${userName}, nuestro equipo ha respondido a tu ticket de soporte.`) +
				highlight("Asunto", subject) +
				paragraph("Revisa la respuesta y responde si necesitas mas ayuda.") +
				ctaButton("Ver respuesta", `https://visitalo.app/dashboard/soporte/${ticketId}`),
		);

		return this.send(userEmail, `Respuesta a tu ticket - ${subject}`, html);
	}

	async sendAgencyInvitation(
		toEmail: string,
		agencyName: string,
		token: string,
		clientUrl: string,
	): Promise<SendResult> {
		const acceptUrl = `${clientUrl}/dashboard/agente/agencia/unirse?token=${token}`;
		const html = emailLayout(
			heading(`Te invitaron a unirte a ${agencyName}`) +
				paragraph(
					`Recibiste una invitación para unirte a la agencia <strong>${agencyName}</strong> en Visitalo.app.`,
				) +
				paragraph(
					"Si tienes una cuenta de agente, haz clic en el botón para aceptar la invitación. La invitación expira en 7 días.",
				) +
				ctaButton("Aceptar invitación", acceptUrl) +
				paragraph("Si no esperabas esta invitación, puedes ignorar este email."),
		);
		return this.send(toEmail, `Invitación para unirte a ${agencyName} — Visitalo.app`, html);
	}

	async sendPasswordReset(email: string, name: string, token: string): Promise<SendResult> {
		const resetUrl = `https://visitalo.app/auth/reset-password?token=${token}`;

		const html = emailLayout(
			heading("Recupera tu contrasena") +
				paragraph(`Hola ${name}, recibimos una solicitud para restablecer tu contrasena.`) +
				paragraph("Haz clic en el boton de abajo para crear una nueva contrasena.") +
				ctaButton("Restablecer contrasena", resetUrl) +
				paragraph("Si el boton no funciona, copia y pega esta URL en tu navegador:") +
				`<p style="margin:0 0 12px;font-size:13px;color:#6b7280;word-break:break-all;">${resetUrl}</p>` +
				paragraph("Si no solicitaste este cambio, puedes ignorar este email."),
		);

		return this.send(email, "Recupera tu contrasena - Visitalo.app", html);
	}
}
