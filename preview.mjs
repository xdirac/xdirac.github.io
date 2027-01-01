import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.xml':'application/xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}
const base = path.resolve('dist')
http.createServer((req,res) => {
  try {
    const url = decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file = path.resolve(base,'.'+(url==='/'?'/index.html':url))
    if (!file.startsWith(base+path.sep) || !fs.statSync(file).isFile()) throw Error()
    res.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream')
    fs.createReadStream(file).pipe(res)
  } catch { res.writeHead(404).end('Not found') }
}).listen(4173, '127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
