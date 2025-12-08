export const derivePhoneSegments = (input: string) => {
	const digits = input.replace(/\D/g, "");
	if (!digits) return [];

	const parts = [`phone:${digits}`];

	if (digits.length >= 2) {
		parts.push(`phone-last2:${digits.slice(-2)}`);
	}

	if (digits.length >= 3) {
		const prefix =
			digits.startsWith("7") && digits.length >= 4
				? digits.slice(1, 4)
				: digits.slice(0, 3);
		if (prefix.length === 3) {
			parts.push(`phone-prefix3:${prefix}`);
		}
	}

	if (digits.length >= 4) {
		parts.push(`phone-last4:${digits.slice(-4)}`);
	}

	return Array.from(new Set(parts));
};
