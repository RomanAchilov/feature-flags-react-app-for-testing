import { z } from "zod";

export const AttributeEntrySchema = z.object({
	key: z.string(),
	value: z.string(),
});

export type AttributeEntry = z.infer<typeof AttributeEntrySchema>;

const AttributeEntriesSchema = z.array(AttributeEntrySchema);

export const coerceAttributeValue = (rawValue: string): unknown => {
	const trimmedValue = rawValue.trim();

	if (trimmedValue.length === 0) {
		return "";
	}

	try {
		return JSON.parse(trimmedValue);
	} catch {
		return trimmedValue;
	}
};

export const stringifyAttributeValue = (value: unknown): string => {
	if (value === undefined || value === null) {
		return "";
	}

	if (typeof value === "string") {
		return value;
	}

	try {
		return JSON.stringify(value);
	} catch {
		return String(value);
	}
};

export const attributesToEntries = (
	attributes?: Record<string, unknown>,
): AttributeEntry[] => {
	if (!attributes) {
		return [];
	}

	return Object.entries(attributes).map(([key, value]) => ({
		key,
		value: stringifyAttributeValue(value),
	}));
};

export const entriesToAttributes = (
	entries: AttributeEntry[],
): Record<string, unknown> => {
	const validatedEntries = AttributeEntriesSchema.parse(entries);

	return validatedEntries.reduce<Record<string, unknown>>(
		(acc, { key, value }) => {
			const trimmedKey = key.trim();
			if (!trimmedKey) {
				return acc;
			}

			acc[trimmedKey] = coerceAttributeValue(value);
			return acc;
		},
		{},
	);
};
