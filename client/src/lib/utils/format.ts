export function formatPrice(price: number | string): string {
	const num = typeof price === "string" ? parseFloat(price) : price;
	return new Intl.NumberFormat("es-VE", {
		style: "currency",
		currency: "USD",
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	}).format(num);
}

export function formatDate(date: string | Date): string {
	const d = typeof date === "string" ? new Date(date) : date;
	return new Intl.DateTimeFormat("es-VE", {
		year: "numeric",
		month: "long",
		day: "numeric",
	}).format(d);
}

export function formatRelativeDate(date: string | Date): string {
	const d = typeof date === "string" ? new Date(date) : date;
	const now = new Date();
	const diffMs = now.getTime() - d.getTime();
	const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

	if (diffDays === 0) return "Hoy";
	if (diffDays === 1) return "Ayer";
	if (diffDays < 7) return `Hace ${diffDays} días`;
	if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} semanas`;
	return formatDate(d);
}

export function formatArea(area: number | string | null): string {
	if (area === null) return "-";
	const num = typeof area === "string" ? parseFloat(area) : area;
	return `${num.toLocaleString("es-VE")} m²`;
}
