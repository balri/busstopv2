export function isChristmasThemeActive(date = new Date()): boolean {
	const parts = new Intl.DateTimeFormat('en-AU', {
		timeZone: 'Australia/Brisbane',
		month: 'numeric',
		day: 'numeric',
	}).formatToParts(date);
	const month = parts.find((part) => part.type === 'month')?.value;
	const day = Number(parts.find((part) => part.type === 'day')?.value);

	return month === '12' && day <= 26;
}
