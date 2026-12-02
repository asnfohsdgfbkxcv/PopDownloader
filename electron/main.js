const { app, BrowserWindow, dialog, shell } = require('electron')
const fs = require('fs')
const http = require('http')
const path = require('path')
const { spawnSync } = require('child_process')
const { patchChildProcess, unpackAsarPath } = require('./child-process-asar')
const { resolveDesktopListen } = require('./listen-config')

// 必须在加载 server 之前打补丁，转码模块会在加载时拿走 spawn。
patchChildProcess()

const isSelfCheck = process.env.POPDOWNLOADER_SELF_CHECK === '1'

if (!isSelfCheck && !app.requestSingleInstanceLock()) {
  app.exit(0)
} else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows()

    if (!window) {
      return
    }

    if (window.isMinimized()) {
      window.restore()
    }

    window.focus()
  })

  app.whenReady().then(() => boot()).catch((error) => {
    console.error(error)
    app.exit(1)
  })
}

async function boot() {
  const listen = resolveDesktopListen(app)
  process.env.PORT = String(listen.port)
  process.env.HOST = listen.host
  console.log(`PopDownloader desktop listening on http://${listen.host}:${listen.port}`)

  if (listen.configPath) {
    console.log(`Using listen config ${listen.configPath}`)
  }

  let server

  try {
    assertFrontendBuild()
    server = await startServer()

    if (isSelfCheck) {
      await runSelfCheck(listen)
      server.close()
      writeSelfCheckMarker()
      app.exit(0)
      return
    }
  } catch (error) {
    const message = error && error.message ? error.message : String(error)
    console.error(message)

    if (!isSelfCheck) {
      dialog.showErrorBox('PopDownloader', message)
    }

    app.exit(1)
    return
  }

  createWindow(pageHost(listen.host), listen.port)

  const closeServer = () => {
    if (server.listening) {
      server.close()
    }
  }

  app.on('window-all-closed', () => {
    closeServer()
    app.quit()
  })
  app.on('before-quit', closeServer)
}

function writeSelfCheckMarker() {
  const marker = process.env.POPDOWNLOADER_SELF_CHECK_FILE

  if (!marker) {
    return
  }

  fs.writeFileSync(marker, 'ok\n')
}

function assertFrontendBuild() {
  const indexFile = path.join(__dirname, '..', 'dist', 'index.html')

  if (!fs.existsSync(indexFile)) {
    throw new Error('找不到前端构建产物 dist/index.html。开发时请先运行 npm run build。')
  }
}

function startServer() {
  const started = require('../server/index.js')
  const server = started.server
  const port = started.port

  return new Promise((resolve, reject) => {
    let settled = false

    const fail = (error) => {
      if (settled) {
        return
      }

      settled = true

      if (error && error.code === 'EADDRINUSE') {
        reject(new Error(
          `端口 ${port} 已被占用。可以设置环境变量 PORT，使用 --port，或在 %APPDATA%\\PopDownloader\\config.json 里修改 port。`,
        ))
        return
      }

      reject(error)
    }

    const done = () => {
      if (settled) {
        return
      }

      settled = true
      resolve(server)
    }

    server.once('error', fail)
    server.once('listening', done)

    if (server.listening) {
      done()
    }
  })
}

async function runSelfCheck(listen) {
  const Database = require('better-sqlite3')
  const database = new Database(':memory:')
  database.close()

  const ffmpegPath = unpackAsarPath(require('@ffmpeg-installer/ffmpeg').path)
  const ffmpeg = spawnSync(ffmpegPath, ['-version'], { encoding: 'utf8' })

  if (ffmpeg.status !== 0) {
    throw new Error(
      `ffmpeg 无法运行：${ffmpegPath}\n${ffmpeg.error || ffmpeg.stderr || ffmpeg.stdout || ''}`,
    )
  }

  const healthHost = listen.host === '0.0.0.0' || listen.host === '::'
    ? '127.0.0.1'
    : listen.host
  const health = JSON.parse(await requestText(`http://${healthHost}:${listen.port}/api/health`))

  if (Number(health.port) !== listen.port) {
    throw new Error(`health 端口不正确：${JSON.stringify(health)}`)
  }

  const page = await requestText(`http://${healthHost}:${listen.port}/`)

  if (!page.includes('id="app"')) {
    throw new Error('打包结果里没有前端页面')
  }

  console.log(`self-check-ok port=${listen.port} ffmpeg=${ffmpegPath}`)
}

function requestText(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, (response) => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => {
        body += chunk
      })
      response.on('end', () => {
        if (response.statusCode !== 200) {
          reject(new Error(`GET ${url} -> ${response.statusCode} ${body.slice(0, 300)}`))
          return
        }

        resolve(body)
      })
    })

    request.setTimeout(8000, () => {
      request.destroy(new Error(`timeout ${url}`))
    })
    request.on('error', reject)
  })
}

function pageHost(host) {
  if (host === '0.0.0.0' || host === '::') {
    return '127.0.0.1'
  }

  return host
}

function createWindow(host, port) {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    title: 'PopDownloader',
    backgroundColor: '#101014',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  })

  window.once('ready-to-show', () => {
    window.show()
  })

  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  window.webContents.on('will-navigate', (event, url) => {
    let parsed

    try {
      parsed = new URL(url)
    } catch {
      event.preventDefault()
      return
    }

    const local = parsed.hostname === host || parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost'

    if (!local) {
      event.preventDefault()
      shell.openExternal(url)
    }
  })

  window.loadURL(`http://${host}:${port}/`)
  return window
}
