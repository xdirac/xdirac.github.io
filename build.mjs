import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import MarkdownIt from 'markdown-it'
import math from '@traptitech/markdown-it-katex'
import hljs from 'highlight.js'
import { parse } from 'yaml'
import { landscape } from './landscape.mjs'

const read = file => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
const site = JSON.parse(read('site.json'))
const md = new MarkdownIt({
  highlight: (src, lang) => hljs.getLanguage(lang) ? hljs.highlight(src, {language:lang}).value : ''
}).use(math, {throwOnError:false, trust:false})
const esc = s => md.utils.escapeHtml(String(s))
const out = 'dist'
const write = (file, data) => {
  fs.mkdirSync(path.dirname(path.join(out,file)), {recursive:true})
  fs.writeFileSync(path.join(out,file), data)
}
const toDay = time => new Date(new Date(time).valueOf()+8*3600000).toISOString().slice(0,10)
function firstDay(file) {
  try {
    const dates = execFileSync('git',['log','--follow','--format=%aI','--',file],{encoding:'utf8'}).trim()
    if (dates) return toDay(dates.split('\n').at(-1))
  } catch { /* Downloaded source may not include a Git history. */ }
  return toDay(fs.statSync(file).mtime)
}

function post(file) {
  const raw = read('posts/'+file)
  const header = raw.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/)
  const info = header ? parse(header[1]) || {} : {}
  let body = raw.slice(header?.[0].length || 0).trim()
  const h1 = body.match(/^#\s+([^\n]+)/)
  const stem = path.parse(file).name
  const title = String(info.title || h1?.[1] || stem.replace(/^\d{4}-\d\d-\d\d-/, ''))
  if (h1 && (!info.title || h1[1].trim() === title)) body = body.slice(h1[0].length).trim()
  const date = String(info.date || stem.match(/^\d{4}-\d\d-\d\d(?=-)/)?.[0] || firstDay('posts/'+file))
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(Date.parse(date)) || toDay(date)!==date) throw Error(file+' 的日期请用 YYYY-MM-DD')
  const category = String(info.category || '随笔')
  const url = 'posts/'+encodeURIComponent(stem)+'.html'
  return {title, date, category, url, body, stem}
}
const posts = fs.readdirSync('posts',{withFileTypes:true})
  .filter(f=>f.isFile() && /\.md$/i.test(f.name) && !/^[_.]/.test(f.name))
  .map(f=>post(f.name)).sort((a,b)=>b.date.localeCompare(a.date)||a.stem.localeCompare(b.stem))
const years = [...new Set(posts.map(p=>p.date.slice(0,4)))]
const categories = [...new Set([...(Array.isArray(site.categories) ? site.categories.map(String) : []), ...posts.map(p=>p.category)])]
const icons = {
  search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
  moon:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  rss:'<path d="M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9"/><circle cx="5" cy="19" r="1" fill="currentColor"/>'
}
const icon = key => `<svg class="i ${key}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`
const htmlTitle = esc(site.title)
const hero = `<section class="hero"><div><h1>${htmlTitle}<i></i></h1><p>${esc(site.subtitle)}</p></div><div class="lake" aria-hidden="true"></div></section>`
const year = toDay(Date.now()).slice(0,4)
function page(title, content, active='', prefix='', formulas=false) {
  const link = (file,label)=>`<a href="${prefix}${file}.html" ${active===file?'aria-current="page"':''}>${label}</a>`
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title?esc(title)+' · ':''}${htmlTitle}</title>
<meta name="description" content="${esc(title || site.subtitle)}">
<script>try { if (localStorage.mode==='dark') document.documentElement.dataset.mode='dark' } catch {}</script>
<link rel="icon" href="${prefix}assets/cat.svg"><link rel="stylesheet" href="${prefix}assets/style.css?v=2">
${formulas?`<link rel="stylesheet" href="${prefix}assets/katex.min.css">`:''}
<link rel="alternate" type="application/rss+xml" href="${prefix}feed.xml" title="${htmlTitle}">
<script defer src="${prefix}assets/app.js"></script></head>
<body data-root="${prefix}"><header><a class="brand" href="${prefix}index.html"><img alt="" src="${prefix}assets/cat.svg">${esc(site.author)}</a>
<nav>${link('index','首页')}${link('archive','归档')}${link('about','关于')}</nav>
<div class="tools"><button id="find" title="搜索文章 (/)" aria-label="搜索文章">${icon('search')}</button><button id="mode" aria-label="切换深浅模式">${icon('moon')}${icon('sun')}</button></div></header>
<main>${content}</main>
<footer>© ${year} ${esc(site.author)}<a href="${prefix}feed.xml">${icon('rss')} RSS</a></footer>
<dialog aria-label="搜索文章"><div class="bar">${icon('search')}<input type="search" placeholder="搜索标题、分类或正文" aria-label="搜索关键词" autofocus><button aria-label="关闭搜索">${icon('close')}</button></div><div id="results" aria-live="polite"></div></dialog>
</body></html>`
}
const row = p => `<a class="row" data-category="${esc(p.category)}" href="${p.url}"><time datetime="${p.date}">${p.date.slice(5)}</time><span>${esc(p.title)}</span><small>${esc(p.category)}</small>${icon('arrow')}</a>`
const filter = `<label class="filter"><select aria-label="按分类筛选"><option value="">全部分类</option>${categories.map(c=>`<option>${esc(c)}</option>`).join('')}</select>${icon('down')}</label>`
const list = archive => {
  const groups = years.map(y=>`<section class="group"><div class="group-title"><h2>${y}</h2></div>
${posts.filter(p=>p.date.startsWith(y)).map(row).join('')}</section>`).join('')
  if (!groups) return '<p class="list-empty">还没有文章。</p>'
  return `${archive?'':`<div class="list-tools">${filter}</div>`}${groups}${archive?'':'<p class="list-empty" hidden>这个分类下还没有文章。</p>'}`
}

fs.rmSync(out,{recursive:true,force:true})
fs.cpSync('assets','dist/assets',{recursive:true})
const lake = landscape()
write('assets/lake.svg',lake)
write('assets/night.svg',landscape(true))
write('posts/images/lake.svg',lake)
for (const file of fs.readdirSync('posts',{recursive:true})) {
  if (/\.(png|webp|jpe?g|gif|avif|svg)$/i.test(file) && !file.split(path.sep).some(s=>s.startsWith('.')) && fs.lstatSync(path.join('posts',file)).isFile())
    write(path.join('posts',file),fs.readFileSync(path.join('posts',file)))
}
write('index.html',page('',hero+list(false),'index'))
write('archive.html',page('归档',`<div class="heading"><h1>归档</h1><p>共 ${posts.length} 篇文章</p></div>${list(true)}`,'archive'))
write('about.html',page('关于',`<article><h1>关于</h1>${md.render(read('about.md'))}</article>`,'about'))
for (const [i,p] of posts.entries()) {
  const body = md.render(p.body)
  const next = posts[i+1]
  const content = `<article><a class="back" href="../index.html">← 返回首页</a><h1>${esc(p.title)}</h1>
  <div class="meta"><time>${p.date}</time> · ${esc(p.category)}</div>
  ${body}${next ? `<a class="next" href="../${next.url}">下一篇 · ${esc(next.title)} ${icon('arrow')}</a>`:''}</article>`
  write('posts/'+p.stem+'.html',page(p.title,content,'','../',body.includes('class="katex')))
}
for (const file of ['katex.min.css','fonts']) fs.cpSync('node_modules/katex/dist/'+file,'dist/assets/'+file,{recursive:true})
fs.copyFileSync('node_modules/katex/LICENSE','dist/assets/katex-license.txt')
write('assets/search.js', 'window.blogPosts='+JSON.stringify(posts.map(({stem,...p})=>p))+';')
write('feed.xml',`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${htmlTitle}</title><link>${esc(site.url)}/</link><description>${esc(site.subtitle)}</description>
${posts.slice(0,30).map(p=>`<item><title>${esc(p.title)}</title><link>${esc(site.url)}/${p.url}</link><guid>${esc(site.url)}/${p.url}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><category>${esc(p.category)}</category></item>`).join('\n')}
</channel></rss>`)
write('.nojekyll','')
console.log('已生成 '+posts.length+' 篇文章 → dist/index.html')
