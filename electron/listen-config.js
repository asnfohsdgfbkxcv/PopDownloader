const fs = require('fs')
const path = require('path')
const { DEFAULT_PORT, resolveHost, resolvePort } = require('../server/config/listen')

function parseArgs(argv) {
  const result = {}

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]

    if (arg === '--port' && argv[index + 1]) {
      result.port = argv[index + 1]
      index += 1
    } else if (arg.startsWith('--port=')) {
      result.port = arg.slice('--port='.length)
    } else if (arg === '--host' && argv[index + 1]) {
      result.host = argv[index + 1]
      index += 1
    } else if (arg.startsWith('--host=')) {
      result.host = arg.slice('--host='.length)
    }
  }

  return result
}

function readConfig(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

function configCandidates(app) {
  const files = []

  if (process.env.POPDOWNLOADER_CONFIG) {
    files.push(process.env.POPDOWNLOADER_CONFIG)
  }

  // electron-builder portable 会把真正的 exe 目录放在这个变量里
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    files.push(path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'popdownloader.config.json'))
  }

  if (app.isPackaged) {
    files.push(path.join(path.dirname(process.execPath), 'popdownloader.config.json'))
  }

  files.push(path.join(app.getPath('userData'), 'config.json'))
  return files
}

function resolveDesktopListen(app) {
  const args = parseArgs(process.argv)
  let fileConfig = null
  let configPath = ''

  for (const file of configCandidates(app)) {
    const parsed = readConfig(file)

    if (parsed) {
      fileConfig = parsed
      configPath = file
      break
    }
  }

  fileConfig = fileConfig || {}

  const port = resolvePort(
    args.port ?? (process.env.PORT || undefined) ?? fileConfig.port ?? DEFAULT_PORT,
  )
  const host = resolveHost(
    args.host ?? process.env.HOST ?? fileConfig.host ?? '127.0.0.1',
    '127.0.0.1',
  )

  return {
    port,
    host,
    configPath,
  }
}

module.exports = {
  configCandidates,
  parseArgs,
  resolveDesktopListen,
}
