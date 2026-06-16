import { describe, expect, it } from 'vitest'
import { Environment } from '../types'
import { getAppOrigin } from './getAppOrigin'

const env = (e: Partial<Environment>) => e as Environment

describe('getAppOrigin', () => {
	it('returns the canonical origin per environment', () => {
		expect(getAppOrigin(env({ TLDRAW_ENV: 'production' }))).toBe('https://www.tldraw.com')
		expect(getAppOrigin(env({ TLDRAW_ENV: 'staging' }))).toBe('https://staging.tldraw.com')
		expect(getAppOrigin(env({ TLDRAW_ENV: 'development' }))).toBe('http://localhost:3000')
	})

	it('derives the preview origin from WORKER_NAME', () => {
		expect(
			getAppOrigin(env({ TLDRAW_ENV: 'preview', WORKER_NAME: 'pr-7731-tldraw-multiplayer' }))
		).toBe('https://pr-7731-preview-deploy.tldraw.com')
	})

	it('falls back to staging for a preview without a worker name', () => {
		expect(getAppOrigin(env({ TLDRAW_ENV: 'preview' }))).toBe('https://staging.tldraw.com')
	})
})
