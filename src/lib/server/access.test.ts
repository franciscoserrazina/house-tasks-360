import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { accessEmail } from './access';

const team = 'team.example.com';
const aud = 'app-aud';
let pair: CryptoKeyPair;
let jwk: JsonWebKey;

const enc = (v: string | Uint8Array) => Buffer.from(v as string).toString('base64url');
async function token(claims: object = {}, header: object = {}) {
	const h = enc(JSON.stringify({ alg: 'RS256', kid: 'k1', ...header }));
	const p = enc(
		JSON.stringify({ aud: [aud], iss: `https://${team}`, exp: Date.now() / 1000 + 60, email: 'Me@Example.com', ...claims })
	);
	const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(`${h}.${p}`));
	return `${h}.${p}.${enc(new Uint8Array(sig))}`;
}

beforeAll(async () => {
	pair = (await crypto.subtle.generateKey(
		{ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
		true,
		['sign', 'verify']
	)) as CryptoKeyPair;
	jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
	vi.stubGlobal('fetch', async () => Response.json({ keys: [{ ...jwk, kid: 'k1' }] }));
	vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.useRealTimers());

describe('accessEmail', () => {
	it('accepts a valid token', async () => {
		expect(await accessEmail(await token(), team, aud)).toBe('me@example.com');
	});
	it('accepts the team domain pasted as a URL', async () => {
		expect(await accessEmail(await token(), `https://${team}/`, ` ${aud} `)).toBe('me@example.com');
	});
	it('refuses everything until configured', async () => {
		expect(await accessEmail(await token(), '', '')).toBeNull();
	});
	it('refuses wrong audience, issuer, expiry and algorithm', async () => {
		expect(await accessEmail(await token({ aud: ['other'] }), team, aud)).toBeNull();
		expect(await accessEmail(await token({ iss: 'https://evil.example.com' }), team, aud)).toBeNull();
		expect(await accessEmail(await token({ exp: 1 }), team, aud)).toBeNull();
		expect(await accessEmail(await token({}, { alg: 'none' }), team, aud)).toBeNull();
	});
	it('refuses tampered and malformed tokens without throwing', async () => {
		const [h, , s] = (await token()).split('.');
		const p = enc(JSON.stringify({ aud: [aud], iss: `https://${team}`, exp: 9e9, email: 'evil@example.com' }));
		expect(await accessEmail(`${h}.${p}.${s}`, team, aud)).toBeNull();
		expect(await accessEmail('a.b.c', team, aud)).toBeNull();
		expect(await accessEmail('garbage', team, aud)).toBeNull();
	});
	it('fetches keys again after a rotation', async () => {
		await accessEmail(await token(), team, aud);
		vi.stubGlobal('fetch', async () => Response.json({ keys: [{ ...jwk, kid: 'k2' }] }));
		const t = await token({ exp: 9e9 }, { kid: 'k2' });
		vi.useFakeTimers({ now: Date.now() + 120_000, toFake: ['Date'] });
		expect(await accessEmail(t, team, aud)).toBe('me@example.com');
	});
});
