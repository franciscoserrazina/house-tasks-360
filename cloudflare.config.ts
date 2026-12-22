import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { bindings, defineConfig } from 'cf/config';

// Your own values live in .env, which is not committed. See .env.example.
if (existsSync('.env')) loadEnvFile('.env');

export default defineConfig({
	worker: {
		name: 'casa',
		compatibilityDate: '2026-12-01',
		env: {
			// Created on first deploy if it doesn't exist yet.
			DB: bindings.d1({ name: 'casa' }),
			// From Zero Trust → Access → your application: the team domain
			// (e.g. yourteam.cloudflareaccess.com) and the Application Audience (AUD) tag.
			// Until both are set, the deployed app refuses every request.
			ACCESS_TEAM_DOMAIN: bindings.text(process.env.ACCESS_TEAM_DOMAIN ?? ''),
			ACCESS_AUD: bindings.text(process.env.ACCESS_AUD ?? '')
		}
	}
});
