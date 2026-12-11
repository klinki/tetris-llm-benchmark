import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const files = new Map([
  ['/', 'index.html'], ['/index.html', 'index.html'], ['/style.css','style.css'],
  ['/dist/game.js','dist/game.js'], ['/dist/main.js','dist/main.js']
])
createServer(async (req, res) => {
  const file = files.get(req.url.split('?')[0])
  if (!file) return res.writeHead(404).end()
  try {
    const data = await readFile(file)
    const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html'
    res.writeHead(200, {'Content-Type': type + '; charset=utf-8'}).end(data)
  } catch {
    res.writeHead(500).end()
  }
}).listen(8321, 'localhost', () => console.log('http://localhost:8321'))
