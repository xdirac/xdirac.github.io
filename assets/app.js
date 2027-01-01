const $ = selector => document.querySelector(selector)
const root = document.documentElement
$('#mode').onclick = () => {
  root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark'
  try { localStorage.mode = root.dataset.mode } catch {}
}
const select = $('.filter select')
if (select) {
  function update() {
    const rows = [...document.querySelectorAll('.row')]
    for (const row of rows)
      row.hidden = !!select.value && row.dataset.category !== select.value
    for (const group of document.querySelectorAll('.group'))
      group.hidden = !group.querySelector('.row:not([hidden])')
    const empty = $('.list-empty')
    if (empty) empty.hidden = !select.value || rows.some(row=>!row.hidden)
  }
  select.onchange = update
  window.addEventListener('pageshow', update)
}

const modal = $('dialog')
const input = $('.bar input')
const results = $('#results')
const prefix = document.body.dataset.root
function search() {
  if (!window.blogPosts) return
  const words = input.value.trim().toLowerCase().split(/\s+/)
  results.replaceChildren()
  for (const {url,title,body,category,date} of window.blogPosts) {
    const text = [title,body,category,date].join(' ').toLowerCase()
    if (!words.every(w=>text.includes(w))) continue
    const link = document.createElement('a')
    link.href = prefix+url
    link.textContent = title
    const info = document.createElement('time')
    info.textContent = date+' · '+category
    link.append(info)
    results.append(link)
  }
  if (!results.childElementCount) results.innerHTML = '<p>没有找到文章，试试别的关键词。</p>'
}
$('#find').onclick = () => {
  modal.showModal()
  input.focus()
  input.select()
  if (window.blogPosts) return search()
  const script = document.createElement('script')
  script.src = prefix+'assets/search.js'
  script.onload = search
  script.onerror = () => { results.innerHTML = '<p>加载失败，请关闭后重试。</p>' }
  results.innerHTML = '<p>正在加载…</p>'
  document.head.append(script)
}
input.oninput = search
$('.bar button').onclick = () => modal.close()
modal.onclick = e => { if (e.target === modal) modal.close() }
document.addEventListener('keydown', e => {
  if (e.isComposing) return
  if (modal.open) {
    if (e.key==='Enter' && e.target===input) results.querySelector('a')?.click()
  } else if (e.key==='/' || ((e.ctrlKey || e.metaKey) && e.key==='k')) {
    e.preventDefault()
    $('#find').click()
  }
})
