const express = require('express')
const path = require('path')
const fs = require('fs')
const apiDefinitions = require('./apis')
const { resolveHost, resolvePort } = require('./config/listen')

const app = express()
const port = resolvePort()
const host = resolveHost()
const distPath = path.join(__dirname, '..', 'dist')

app.use(express.json())
app.use(express.urlencoded({ extended: false }))

for (const definition of apiDefinitions) {
  app[definition.method](definition.path, definition.handler)
}

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath))

  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

function onListening() {
  const address = server.address()
  const shownHost = address && typeof address === 'object' ? address.address : 'localhost'
  console.log(`PopDownloader server listening on http://${shownHost}:${port}`)
}

const server = host
  ? app.listen(port, host, onListening)
  : app.listen(port, onListening)

module.exports = {
  app,
  server,
  port,
}
