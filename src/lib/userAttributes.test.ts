import { describe, expect, it } from "vitest";

import { attributesToEntries, entriesToAttributes } from "./userAttributes";

describe("user attributes helpers", () => {
	it("converts attributes to editable entries", () => {
		const entries = attributesToEntries({
			betaTester: true,
			accountAge: 365,
			meta: { tier: "gold" },
		});

		expect(entries).toEqual([
			{ key: "betaTester", value: "true" },
			{ key: "accountAge", value: "365" },
			{ key: "meta", value: '{"tier":"gold"}' },
		]);
	});

	it("parses entries back to typed attributes", () => {
		const attributes = entriesToAttributes([
			{ key: "betaTester", value: "true" },
			{ key: "accountAge", value: "42" },
			{ key: "notes", value: "stable" },
			{ key: "segments", value: '["employee","beta"]' },
			{ key: "", value: "should-be-ignored" },
		]);

		expect(attributes).toEqual({
			accountAge: 42,
			betaTester: true,
			notes: "stable",
			segments: ["employee", "beta"],
		});
	});
});
