/**
 * 本仓库的默认监听端口。
 * 上游默认是 3001；这里改成 17810，避免和 MoviePilot 常用的 3001 冲突。
 * PORT 仍可覆盖。HOST 为空时保持上游行为：监听所有网卡。
 * 桌面版会自行把 HOST 设为 127.0.0.1。
 */
const DEFAULT_PORT = 17810

function resolvePort(raw = process.env.PORT) {
  if (raw == null || String(raw).trim() === '') {
    return DEFAULT_PORT
  }

  const parsed = Number(raw)

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    console.warn(`Ignoring invalid PORT=${raw}, using ${DEFAULT_PORT}`)
    return DEFAULT_PORT
  }

  return parsed
}

function resolveHost(raw = process.env.HOST, fallback) {
  const host = raw == null ? '' : String(raw).trim()

  if (!host) {
    return fallback
  }

  return host
}

module.exports = {
  DEFAULT_PORT,
  resolvePort,
  resolveHost,
}
