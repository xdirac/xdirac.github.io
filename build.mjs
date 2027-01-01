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

function post(file, url, defaults = {}) {
  const raw = read(file)
  const header = raw.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/)
  const info = header ? parse(header[1]) || {} : {}
  let body = raw.slice(header?.[0].length || 0).trim()
  const h1 = body.match(/^#\s+([^\n]+)/)
  const stem = path.parse(file).name
  const title = String(info.title || h1?.[1] || stem.replace(/^\d{4}-\d\d-\d\d-/, ''))
  if (h1 && (!info.title || h1[1].trim() === title)) body = body.slice(h1[0].length).trim()
  const date = String(info.date || stem.match(/^\d{4}-\d\d-\d\d(?=-)/)?.[0] || defaults.date || firstDay(file))
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(Date.parse(date)) || toDay(date)!==date) throw Error(file+' 的日期请用 YYYY-MM-DD')
  const category = String(info.category || defaults.category || '随笔')
  url = url || 'posts/'+encodeURIComponent(stem)+'.html'
  const order = info.order == null || info.order === '' ? null : Number(info.order)
  return {title, date, category, url, body, stem, file, summary: String(info.summary || ''), order: Number.isFinite(order) ? order : null}
}
const posts = fs.readdirSync('posts',{withFileTypes:true})
  .filter(f=>f.isFile() && /\.md$/i.test(f.name) && !/^[_.]/.test(f.name))
  .map(f=>post('posts/'+f.name)).sort((a,b)=>b.date.localeCompare(a.date)||a.stem.localeCompare(b.stem))
function childPosts(parent) {
  const dir = path.join('posts', parent.stem)
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return []
  return fs.readdirSync(dir,{withFileTypes:true})
    .filter(f=>f.isFile() && /\.md$/i.test(f.name) && !/^[_.]/.test(f.name))
    .map(f=>{
      const stem = path.parse(f.name).name
      const url = 'posts/'+encodeURIComponent(parent.stem)+'/'+encodeURIComponent(stem)+'.html'
      const child = post(path.join(dir, f.name), url, {date: parent.date, category: parent.category})
      child.parent = parent
      return child
    })
    .sort((a,b)=>(a.order ?? 999)-(b.order ?? 999)||a.stem.localeCompare(b.stem))
}
for (const p of posts) p.children = childPosts(p)
const allPosts = posts.flatMap(p=>[p,...p.children])
const childCount = allPosts.length - posts.length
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
<link rel="icon" href="${prefix}assets/cat.svg"><link rel="stylesheet" href="${prefix}assets/style.css?v=3">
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
const childHref = c => `${encodeURIComponent(c.parent.stem)}/${encodeURIComponent(c.stem)}.html`
const subposts = p => p.children.length ? `<section class="subposts" aria-labelledby="subposts-title">
<h2 id="subposts-title">子文件</h2>
<ol class="sub-list">${p.children.map((c,i)=>`<li><a href="${childHref(c)}"><span class="sub-no">${String(i+1).padStart(2,'0')}</span><span class="sub-main"><span class="sub-title">${esc(c.title)}</span>${c.summary?`<span class="sub-summary">${esc(c.summary)}</span>`:''}</span>${icon('arrow')}</a></li>`).join('')}</ol>
</section>` : ''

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
  ${body}${subposts(p)}${next ? `<a class="next" href="../${next.url}">下一篇 · ${esc(next.title)} ${icon('arrow')}</a>`:''}</article>`
  write('posts/'+p.stem+'.html',page(p.title,content,'','../',body.includes('class="katex')))
  for (const [j,c] of p.children.entries()) {
    const childBody = md.render(c.body)
    const prev = p.children[j-1]
    const nextChild = p.children[j+1]
    const parentHref = `../${encodeURIComponent(p.stem)}.html`
    const nav = prev || nextChild ? `<nav class="subnav" aria-label="子文件导航">${prev?`<a href="${encodeURIComponent(prev.stem)}.html">← ${esc(prev.title)}</a>`:''}${nextChild?`<a class="next-sub" href="${encodeURIComponent(nextChild.stem)}.html">${esc(nextChild.title)} ${icon('arrow')}</a>`:''}</nav>` : ''
    const childContent = `<article><div class="crumbs"><a class="back" href="../../index.html">← 返回首页</a><span>·</span><a class="back" href="${parentHref}">返回《${esc(p.title)}》</a></div>
  <h1>${esc(c.title)}</h1>
  <div class="meta"><time>${c.date}</time> · ${esc(c.category)} · ${esc(p.title)} 子文件</div>
  ${childBody}${nav}</article>`
    write('posts/'+p.stem+'/'+c.stem+'.html',page(c.title,childContent,'','../../',childBody.includes('class="katex')))
  }
}
for (const file of ['katex.min.css','fonts']) fs.cpSync('node_modules/katex/dist/'+file,'dist/assets/'+file,{recursive:true})
fs.copyFileSync('node_modules/katex/LICENSE','dist/assets/katex-license.txt')
write('assets/search.js', 'window.blogPosts='+JSON.stringify(allPosts.map(({title,date,category,url,body})=>({title,date,category,url,body})))+';')
write('feed.xml',`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${htmlTitle}</title><link>${esc(site.url)}/</link><description>${esc(site.subtitle)}</description>
${posts.slice(0,30).map(p=>`<item><title>${esc(p.title)}</title><link>${esc(site.url)}/${p.url}</link><guid>${esc(site.url)}/${p.url}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><category>${esc(p.category)}</category></item>`).join('\n')}
</channel></rss>`)
write('.nojekyll','')
console.log('已生成 '+posts.length+' 篇文章'+(childCount ? '、'+childCount+' 篇子文件' : '')+' → dist/index.html')
