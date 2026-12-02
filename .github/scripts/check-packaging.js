const assert = require('assert')
const fs = require('fs')
const { DEFAULT_PORT, resolveHost, resolvePort } = require('../../server/config/listen')
const { parseArgs } = require('../../electron/listen-config')
const { unpackAsarPath } = require('../../electron/child-process-asar')

assert.strictEqual(DEFAULT_PORT, 17810)
assert.strictEqual(resolvePort(''), 17810)
assert.strictEqual(resolvePort('17811'), 17811)
assert.strictEqual(resolvePort('nope'), 17810)
assert.strictEqual(resolveHost(''), undefined)
assert.strictEqual(resolveHost('127.0.0.1'), '127.0.0.1')
assert.strictEqual(resolveHost('', '127.0.0.1'), '127.0.0.1')
assert.strictEqual(parseArgs(['--port', '9', '--host', '127.0.0.1']).port, '9')
assert.strictEqual(parseArgs(['--port=17812']).port, '17812')

const packed = 'C:\\app\\resources\\app.asar\\node_modules\\@ffmpeg-installer\\win32-x64\\ffmpeg.exe'
const unpacked = 'C:\\app\\resources\\app.asar.unpacked\\node_modules\\@ffmpeg-installer\\win32-x64\\ffmpeg.exe'
assert.strictEqual(unpackAsarPath(packed), unpacked)
assert.strictEqual(unpackAsarPath(unpacked), unpacked)
assert.strictEqual(unpackAsarPath('/usr/bin/sqlite3'), '/usr/bin/sqlite3')

const ffmpeg = require('@ffmpeg-installer/ffmpeg').path
assert.ok(fs.existsSync(ffmpeg), `ffmpeg binary missing: ${ffmpeg}`)

const Database = require('better-sqlite3')
const database = new Database(':memory:')
database.prepare('select 1 as ok').get()
database.close()

console.log('packaging-check-ok', ffmpeg)
