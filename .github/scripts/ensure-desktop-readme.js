const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..', '..')
const readmePath = path.join(root, 'README.md')
const section = fs.readFileSync(path.join(__dirname, '..', 'desktop-readme.md'), 'utf8').trim()
const start = '<!-- desktop-fork:start -->'
const end = '<!-- desktop-fork:end -->'

if (!section.includes(start) || !section.includes(end)) {
  console.error('desktop-readme.md must include desktop-fork markers')
  process.exit(1)
}

let readme = fs.readFileSync(readmePath, 'utf8')
const pattern = new RegExp(`${start}[\\s\\S]*?${end}\\n?`)

if (pattern.test(readme)) {
  readme = readme.replace(pattern, `${section}\n`)
} else {
  readme = `${section}\n\n${readme}`
}

const replacements = [
  ['http://localhost:3001', 'http://localhost:17810'],
  ['代理到 `3001`', '代理到 `17810`'],
  [
    '如果 `3001` 被占用，改端口的同时要同步改 `vite.config.mjs` 里的代理目标。',
    '如果 `17810` 被占用，设置环境变量 `PORT`，并同步改 `vite.config.mjs` 里的代理目标。',
  ],
  [
    '默认监听 `3001` 端口，可用环境变量 `PORT` 覆盖。',
    '默认监听 `17810` 端口，可用环境变量 `PORT` 覆盖。桌面版默认只绑定 `127.0.0.1`。',
  ],
]

for (const [from, to] of replacements) {
  readme = readme.split(from).join(to)
}

if (!readme.endsWith('\n')) {
  readme += '\n'
}

fs.writeFileSync(readmePath, readme)
