/* eslint-disable no-console */
//
// Self-provisioning process-compose.
//
// process-compose has no npm package, so installing it is normally a separate brew/curl step before
// you can `yarn dev-app`. This wrapper removes that step: on first use it downloads the pinned binary
// into a gitignored repo dir, then execs it with whatever args it was given. Subsequent runs are
// instant. Only people who actually run the dotcom dev stack pay the (one-time) download, so we don't
// tax every `yarn install`.

import { spawn, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { arch as osArch, platform as osPlatform } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Bump this to upgrade process-compose for everyone; the next `yarn dev-app` re-downloads.
const VERSION = 'v1.116.0'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const binDir = join(repoRoot, '.process-compose')
const binPath = join(binDir, 'process-compose')
const stampPath = join(binDir, '.version')

function releaseAsset(): string {
	const os = osPlatform()
	if (os !== 'darwin' && os !== 'linux') {
		throw new Error(
			`process-compose auto-install only supports macOS and Linux (got ${os}). ` +
				`Install it manually: https://f1bonacc1.github.io/process-compose/installation/`
		)
	}
	const arch = osArch() === 'arm64' ? 'arm64' : 'amd64' // map node's "x64" -> release "amd64"
	return `process-compose_${os}_${arch}.tar.gz`
}

async function ensureBinary(): Promise<void> {
	const installed =
		existsSync(binPath) &&
		existsSync(stampPath) &&
		readFileSync(stampPath, 'utf8').trim() === VERSION
	if (installed) return

	const asset = releaseAsset()
	const url = `https://github.com/F1bonacc1/process-compose/releases/download/${VERSION}/${asset}`
	console.error(`Fetching process-compose ${VERSION} (${asset})…`)

	const res = await fetch(url, { redirect: 'follow' })
	if (!res.ok) {
		throw new Error(`Failed to download process-compose: ${res.status} ${res.statusText} (${url})`)
	}

	mkdirSync(binDir, { recursive: true })
	const tgz = join(binDir, asset)
	writeFileSync(tgz, Buffer.from(await res.arrayBuffer()))
	// The tarball contains the `process-compose` binary at its root. tar ships on macOS and Linux.
	const untar = spawnSync('tar', ['-xzf', tgz, '-C', binDir, 'process-compose'], {
		stdio: 'inherit',
	})
	rmSync(tgz, { force: true })
	if (untar.status !== 0) throw new Error('Failed to extract the process-compose archive')
	chmodSync(binPath, 0o755)
	writeFileSync(stampPath, VERSION)
	console.error(`process-compose ${VERSION} ready (${binPath})`)
}

async function main() {
	await ensureBinary()

	const child = spawn(binPath, process.argv.slice(2), { stdio: 'inherit' })
	const forward = (signal: NodeJS.Signals) => {
		if (!child.killed) child.kill(signal)
	}
	process.on('SIGINT', () => forward('SIGINT'))
	process.on('SIGTERM', () => forward('SIGTERM'))
	process.on('SIGHUP', () => forward('SIGHUP'))
	child.on('error', (error) => {
		console.error(error)
		process.exit(1)
	})
	child.on('exit', (code, signal) => process.exit(signal ? 1 : (code ?? 0)))
}

main().catch((error) => {
	console.error(error)
	process.exit(1)
})
