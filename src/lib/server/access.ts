// Verifies the Cloudflare Access login token, so the app can't be reached
// around Access (for example through the workers.dev address).

interface Jwk extends JsonWebKey {
	kid: string;
}

let keys: { at: number; team: string; list: Jwk[] } | null = null;

async function certs(team: string, fresh = false): Promise<Jwk[]> {
	if (!fresh && keys && keys.team === team && Date.now() - keys.at < 3_600_000) return keys.list;
	const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
	if (!res.ok) throw new Error(`Access certs: ${res.status}`);
	const body = (await res.json()) as { keys: Jwk[] };
	keys = { at: Date.now(), team, list: body.keys };
	return body.keys;
}

function b64url(s: string): Uint8Array<ArrayBuffer> {
	const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
	return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Returns the signed-in email, or null if the token is missing or invalid. */
export async function accessEmail(token: string | null, team: string, aud: string): Promise<string | null> {
	// Cloudflare shows the team domain with https:// in front; accept it either way
	team = team.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
	aud = aud.trim();
	if (!token || !team || !aud) return null;
	try {
		return await verify(token, team, aud);
	} catch (e) {
		// malformed token, or the keys couldn't be fetched: refuse
		console.error('Access check failed', e);
		return null;
	}
}

async function verify(token: string, team: string, aud: string): Promise<string | null> {
	const [h, p, sig] = token.split('.');
	if (!h || !p || !sig) return null;

	const header = JSON.parse(new TextDecoder().decode(b64url(h))) as { kid: string; alg: string };
	if (header.alg !== 'RS256') return null;
	const byKid = (k: Jwk) => k.kid === header.kid;
	// an unknown key id can mean Cloudflare rotated its keys: look again, at most once a minute
	let jwk = (await certs(team)).find(byKid);
	if (!jwk && keys && Date.now() - keys.at > 60_000) jwk = (await certs(team, true)).find(byKid);
	if (!jwk) return null;

	const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
	const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(sig), new TextEncoder().encode(`${h}.${p}`));
	if (!ok) return null;

	const claims = JSON.parse(new TextDecoder().decode(b64url(p))) as {
		aud: string | string[];
		exp: number;
		iss: string;
		email?: string;
	};
	const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
	if (!auds.includes(aud)) return null;
	if (claims.exp * 1000 < Date.now()) return null;
	if (claims.iss !== `https://${team}`) return null;
	return claims.email?.toLowerCase() ?? null;
}
