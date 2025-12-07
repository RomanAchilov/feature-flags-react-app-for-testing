import { z } from "zod";

export const FeatureEnvironmentValues = {
	development: "development",
	staging: "staging",
	production: "production",
} as const;
export const FeatureEnvironmentSchema = z.nativeEnum(FeatureEnvironmentValues);
export type FeatureEnvironment = z.infer<typeof FeatureEnvironmentSchema>;

export const UserContextSchema = z.object({
	id: z.string().min(1),
	role: z.string().optional(),
	country: z.string().optional(),
	segments: z.array(z.string().min(1)).optional(),
	isEmployee: z.boolean().optional(),
	isNewCustomer: z.boolean().optional(),
	phoneNumber: z.string().optional(),
	birthDate: z.string().optional(),
	attributes: z.record(z.string(), z.unknown()).optional(),
});
export type UserContext = z.infer<typeof UserContextSchema>;

export const EvaluateRequestSchema = z.object({
	environment: FeatureEnvironmentSchema,
	user: UserContextSchema,
	flags: z.array(z.string().min(1)),
});
export type EvaluateRequest = z.infer<typeof EvaluateRequestSchema>;

const FlagDecisionSchema = z.preprocess(
	(value) => (typeof value === "string" ? value === "true" : value),
	z.boolean(),
);

export const EvaluateResponseSchema = z.object({
	flags: z.record(z.string(), FlagDecisionSchema),
});
export type EvaluateResponse = z.infer<typeof EvaluateResponseSchema>;

export const FeatureFlagSchema = z.object({
	id: z.string(),
	key: z.string(),
	name: z.string(),
	description: z.string().nullable().optional(),
	tags: z.array(z.string()),
	type: z.string(),
});
export type FeatureFlag = z.infer<typeof FeatureFlagSchema>;

const ApiBaseSchema = z.string().min(1).catch("/api");
const API_BASE = ApiBaseSchema.parse(
	(typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE) ||
		"/api",
);

const withBase = (path: string) => `${API_BASE.replace(/\/$/, "")}${path}`;

const defaultHeaders = {
	"Content-Type": "application/json",
	"x-user-id": "test-app",
};

const FlagsResponseSchema = z.object({ data: z.array(FeatureFlagSchema) });

const parseJson = async (res: Response) => {
	try {
		return (await res.json()) as unknown;
	} catch {
		return null;
	}
};

async function handleResponse<T>(
	res: Response,
	schema: z.ZodSchema<T>,
): Promise<T> {
	const json = await parseJson(res);

	if (!res.ok) {
		const message =
			typeof json === "object" && json && "error" in json
				? ((json as { error?: { message?: string } }).error?.message ??
					res.statusText)
				: res.statusText;
		throw new Error(message || "Request failed");
	}

	if (json === null) {
		throw new Error("Empty response body");
	}

	return schema.parse(json);
}

export async function evaluateFlags(
	environment: FeatureEnvironment,
	user: UserContext,
	flags: string[],
): Promise<Record<string, boolean>> {
	const payload = EvaluateRequestSchema.parse({ environment, user, flags });

	const res = await fetch(withBase("/evaluate"), {
		method: "POST",
		headers: defaultHeaders,
		body: JSON.stringify(payload),
	});

	const body = await handleResponse(res, EvaluateResponseSchema);
	return body.flags;
}

export async function fetchFlags(): Promise<FeatureFlag[]> {
	const res = await fetch(withBase("/flags"), {
		headers: defaultHeaders,
	});
	const body = await handleResponse(res, FlagsResponseSchema);
	return body.data ?? [];
}
