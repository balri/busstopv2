import { describe, expect, it } from 'vitest';

import { haversine, xorDecrypt } from './utils.js';

function xorEncode(value: string, key: string): string {
	const bytes = Buffer.from(value, 'utf8');
	const encoded = Buffer.alloc(bytes.length);

	for (let index = 0; index < bytes.length; index++) {
		encoded[index] = bytes[index]! ^ key.charCodeAt(index % key.length);
	}

	return encoded.toString('base64');
}

describe('haversine', () => {
	it('returns zero for identical coordinates', () => {
		expect(haversine(-27.4698, 153.0251, -27.4698, 153.0251)).toBe(0);
	});

	it('calculates the distance between coordinates in metres', () => {
		expect(haversine(0, 0, 0, 1)).toBeCloseTo(111_195, 0);
	});
});

describe('xorDecrypt', () => {
	it('decodes base64 data encrypted with a repeating key', () => {
		const payload = '{"lat":-27.5,"lon":153}';

		expect(xorDecrypt(xorEncode(payload, 'bus-token'), 'bus-token')).toBe(
			payload,
		);
	});
});
