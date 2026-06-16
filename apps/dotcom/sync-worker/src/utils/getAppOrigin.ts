import { Environment } from '../types'

/**
 * The dotcom client app's origin for this environment — where the `/tla/*` static assets (e.g. the
 * i18n catalogs) are served. Derived from `TLDRAW_ENV` + `WORKER_NAME` (the preview worker name
 * encodes the PR, e.g. `pr-7731-tldraw-multiplayer`), so it needs no extra config and works in
 * preview. Mirrors the origin logic used for Clerk authorized parties (see getAuth.ts).
 */
export function getAppOrigin(env: Environment): string {
	switch (env.TLDRAW_ENV) {
		case 'production':
			return 'https://www.tldraw.com'
		case 'staging':
			return 'https://staging.tldraw.com'
		case 'preview':
			if (env.WORKER_NAME) {
				const previewId = env.WORKER_NAME.replace(/-tldraw-multiplayer$/, '')
				return `https://${previewId}-preview-deploy.tldraw.com`
			}
			return 'https://staging.tldraw.com'
		default:
			return 'http://localhost:3000'
	}
}
