import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import tls from 'node:tls'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')
const certPath = path.resolve(projectRoot, './certs/localhost.crt')
const keyPath = path.resolve(projectRoot, './certs/localhost.key')

function parseCliArgs(argv) {
  let host = '0.0.0.0'
  let port = 5173
  const passthrough = []

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--host' && i + 1 < argv.length) {
      host = argv[i + 1]
      i += 1
      continue
    }
    if (arg.startsWith('--host=')) {
      host = arg.slice('--host='.length)
      continue
    }
    if (arg === '--port' && i + 1 < argv.length) {
      const parsed = Number.parseInt(argv[i + 1], 10)
      if (!Number.isNaN(parsed) && parsed > 0) {
        port = parsed
      }
      i += 1
      continue
    }
    if (arg.startsWith('--port=')) {
      const parsed = Number.parseInt(arg.slice('--port='.length), 10)
      if (!Number.isNaN(parsed) && parsed > 0) {
        port = parsed
      }
      continue
    }
    if (arg === '--strictPort') {
      continue
    }
    passthrough.push(arg)
  }

  return { host, port, passthrough }
}

function getViteBinary() {
  const binName = process.platform === 'win32' ? 'vite.cmd' : 'vite'
  return path.resolve(projectRoot, './node_modules/.bin', binName)
}

function bridgeSockets(left, right) {
  const destroyBoth = () => {
    if (!left.destroyed) left.destroy()
    if (!right.destroyed) right.destroy()
  }
  left.on('error', destroyBoth)
  right.on('error', destroyBoth)
  left.pipe(right)
  right.pipe(left)
}

function ensureDependenciesInstalled() {
  const pkgPath = path.resolve(projectRoot, './package.json')
  if (!fs.existsSync(pkgPath)) return

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  const deps = Object.keys(pkg.dependencies ?? {})
  const missing = deps.filter(
    (dep) => !fs.existsSync(path.join(projectRoot, 'node_modules', ...dep.split('/'))),
  )

  if (missing.length === 0) return

  console.log(
    `[dual-dev] Missing dependencies detected (${missing.join(', ')}). Running npm install...`,
  )
  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const result = spawnSync(npmBin, ['install', '--no-audit', '--no-fund'], {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })

  if (result.status !== 0) {
    console.error('[dual-dev] npm install failed.')
    process.exit(result.status ?? 1)
  }
}

const { host, port, passthrough } = parseCliArgs(process.argv.slice(2))
ensureDependenciesInstalled()

const certsAvailable =
  process.env.VITE_DISABLE_HTTPS !== 'true' &&
  fs.existsSync(certPath) &&
  fs.existsSync(keyPath)

const viteBin = getViteBinary()

if (!certsAvailable) {
  const viteDirect = spawn(
    viteBin,
    ['--host', host, '--port', String(port), ...passthrough],
    {
      cwd: projectRoot,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    },
  )
  viteDirect.on('exit', (code) => {
    process.exit(code ?? 0)
  })
} else {
  const internalHost = '127.0.0.1'
  const internalPort = port + 1

  const viteProc = spawn(
    viteBin,
    ['--host', internalHost, '--port', String(internalPort), '--strictPort', ...passthrough],
    {
      cwd: projectRoot,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    },
  )

  const tlsServer = tls.createServer(
    {
      cert: fs.readFileSync(certPath),
      key: fs.readFileSync(keyPath),
    },
    (tlsSocket) => {
      const upstream = net.connect({ host: internalHost, port: internalPort })
      bridgeSockets(tlsSocket, upstream)
    },
  )

  let tlsPort = 0

  const proxyServer = net.createServer((clientSocket) => {
    clientSocket.on('error', () => {
      if (!clientSocket.destroyed) clientSocket.destroy()
    })

    clientSocket.once('data', (firstChunk) => {
      clientSocket.pause()
      const isTlsHandshake = firstChunk.length > 0 && firstChunk[0] === 0x16
      const targetPort = isTlsHandshake ? tlsPort : internalPort
      const upstream = net.connect({ host: internalHost, port: targetPort })

      upstream.on('error', () => {
        if (!clientSocket.destroyed) clientSocket.destroy()
        if (!upstream.destroyed) upstream.destroy()
      })

      upstream.once('connect', () => {
        upstream.write(firstChunk)
        bridgeSockets(clientSocket, upstream)
        clientSocket.resume()
      })
    })
  })

  tlsServer.listen(0, internalHost, () => {
    const address = tlsServer.address()
    tlsPort = typeof address === 'object' && address !== null ? address.port : 0

    proxyServer.listen(port, host, () => {
      console.log(
        `[dual-dev] HTTP + HTTPS active sur ${host}:${port} -> Vite http://${internalHost}:${internalPort}`,
      )
    })
  })

  const shutdown = (signal) => {
    proxyServer.close()
    tlsServer.close()
    if (!viteProc.killed) {
      viteProc.kill(signal)
    }
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))

  viteProc.on('exit', (code) => {
    proxyServer.close()
    tlsServer.close()
    process.exit(code ?? 0)
  })
}
