import { afterEach, describe, expect, it, vi } from "vitest";

import { evaluateFlags } from "./featureFlags";

const jsonResponse = (body: unknown, status = 200) =>
	({
		ok: status >= 200 && status < 300,
		status,
		json: () => Promise.resolve(body),
	}) as Response;

const mockFetch = (response: Response) => {
	const fetchMock = vi.fn().mockResolvedValue(response);
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
};

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("feature flags client", () => {
	it("sends evaluate requests with validated payload", async () => {
		const fetchMock = mockFetch(jsonResponse({ flags: { "flag-1": true } }));

		const result = await evaluateFlags(
			"development",
			{ id: "user-1", role: "admin" },
			["flag-1"],
		);

		expect(result).toEqual({ "flag-1": true });
		expect(fetchMock).toHaveBeenCalledWith(
			"/api/evaluate",
			expect.objectContaining({
				method: "POST",
				body: expect.stringContaining('"environment":"development"'),
			}),
		);
	});

	it("evaluates multiple flags at once", async () => {
		const fetchMock = mockFetch(
			jsonResponse({ flags: { "flag-1": true, "flag-2": false } }),
		);

		const result = await evaluateFlags(
			"staging",
			{ id: "user-1", segments: ["beta"] },
			["flag-1", "flag-2"],
		);

		expect(result).toEqual({ "flag-1": true, "flag-2": false });
		expect(fetchMock).toHaveBeenCalledWith(
			"/api/evaluate",
			expect.objectContaining({
				method: "POST",
				body: expect.stringContaining('"environment":"staging"'),
			}),
		);
	});

	it("throws when backend responds with error body", async () => {
		mockFetch(jsonResponse({ error: { message: "Validation failed" } }, 422));

		await expect(
			evaluateFlags("development", { id: "user-1" }, ["flag-1"]),
		).rejects.toThrow("Validation failed");
	});
});
