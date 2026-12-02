const childProcess = require('child_process')

/**
 * ffmpeg 等可执行文件打进 asar 后无法被 spawn。
 * electron-builder 会把它们解到 app.asar.unpacked，这里把路径改过去。
 * 未打包时路径里没有 app.asar，替换不会发生。
 */
function unpackAsarPath(file) {
  if (typeof file !== 'string' || !file.includes('app.asar')) {
    return file
  }

  return file.replace(/app\.asar(?!\.unpacked)(?=[\\/])/g, 'app.asar.unpacked')
}

function patchFunction(name) {
  const original = childProcess[name]

  if (typeof original !== 'function' || original.__popdownloaderPatched) {
    return
  }

  function patched(file, ...rest) {
    return original.call(childProcess, unpackAsarPath(file), ...rest)
  }

  patched.__popdownloaderPatched = true
  childProcess[name] = patched
}

function patchChildProcess() {
  for (const name of ['spawn', 'spawnSync', 'execFile', 'execFileSync']) {
    patchFunction(name)
  }
}

module.exports = {
  patchChildProcess,
  unpackAsarPath,
}
