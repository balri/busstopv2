function getBrisbaneDateParts(date: Date): { month: number; day: number } {
	const parts = new Intl.DateTimeFormat('en-AU', {
		timeZone: 'Australia/Brisbane',
		month: 'numeric',
		day: 'numeric',
	}).formatToParts(date);
	const month = Number(parts.find((part) => part.type === 'month')?.value);
	const day = Number(parts.find((part) => part.type === 'day')?.value);

	return { month, day };
}

export function isChristmasThemeActive(date = new Date()): boolean {
	const { month, day } = getBrisbaneDateParts(date);

	return month === 12 && day <= 26;
}

export function isNewYearsThemeActive(date = new Date()): boolean {
	const { month, day } = getBrisbaneDateParts(date);

	return (month === 12 && day >= 27) || (month === 1 && day <= 2);
}
