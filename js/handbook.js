(() => {
  const get = selector => document.querySelector(selector)
  const all = selector => Array.from(document.querySelectorAll(selector))
  const root = document.documentElement

  // Preserve bookmarks into the earlier single-page guide.
  if (/^\/docs\/(index\.html)?$/.test(location.pathname)) {
    const old = new Map([
      ['阅读与搜索', 'reading.html'], ['写一篇文章', 'writing.html'],
      ['使用图床', 'pictures.html'], ['调整站点', '#网站资料'],
      ['预览与发布', 'release.html'], ['常见问题', 'faq.html']
    ])
    try {
      const destination = old.get(decodeURIComponent(location.hash.slice(1)))
      if (destination) location.replace('/docs/' + destination)
    } catch {}
  }

  const mode = get('.mode')
  function applyMode(dark) {
    root.dataset.theme = dark ? 'dark' : 'light'
    mode.setAttribute('aria-checked', String(dark))
    mode.querySelector('use').setAttribute('href', dark ? '#moon' : '#sun')
  }
  applyMode(root.dataset.theme === 'dark')
  mode.onclick = () => {
    applyMode(root.dataset.theme !== 'dark')
    try {
      localStorage.setItem('theme', JSON.stringify({value:root.dataset.theme, expiry:Date.now() + 2 * 86400000}))
    } catch {}
  }

  const shade = get('.shade')
  const menus = all('.mobile button')
  function menu(selected) {
    shade.hidden = !selected
    for (const btn of menus) {
      const open = btn === selected
      btn.setAttribute('aria-expanded', String(open))
      const panel = document.getElementById(btn.getAttribute('aria-controls'))
      panel.classList.toggle('open', open)
      if (open) panel.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
    }
  }
  for (const btn of menus) btn.onclick = () => menu(btn.getAttribute('aria-expanded') === 'true' ? null : btn)
  shade.onclick = () => menu(null)
  matchMedia('(max-width:960px)').addEventListener('change', () => menu(null))
  all('#chapters a, #outline a').forEach(a => a.addEventListener('click', () => menu(null)))

  const links = all('#outline a[class^=level]')
  const headings = links.map(a => document.getElementById(a.getAttribute('href').slice(1)))
  let current = -1
  function syncOutline() {
    const top = get('.top').offsetHeight + get('.mobile').offsetHeight + 38
    let index = headings.findLastIndex(h => h.getBoundingClientRect().top <= top)
    if (window.scrollY + innerHeight >= root.scrollHeight - 2) index = headings.length - 1
    if (index === current) return
    links[current]?.removeAttribute('aria-current')
    current = index
    const a = links[index]
    if (!a) return
    a.setAttribute('aria-current', 'location')
    const outline = get('#outline')
    const y = a.offsetTop - outline.scrollTop
    if (y < 0 || y > outline.clientHeight - a.offsetHeight) outline.scrollTop = a.offsetTop - outline.clientHeight / 2
  }
  addEventListener('scroll', syncOutline, {passive:true})
  addEventListener('resize', syncOutline)
  addEventListener('load', syncOutline)
  syncOutline()

  for (const figure of all('figure.highlight')) {
    const copy = document.createElement('button')
    copy.className = 'copy'
    copy.setAttribute('aria-label','复制代码')
    copy.innerHTML = '<span></span><svg><use href="#copy"/></svg>'
    copy.querySelector('span').textContent = figure.classList[1] || ''
    figure.prepend(copy)
    let timer
    copy.onclick = async () => {
      const code = figure.querySelector('.code pre')
      const text = code.innerText.trimEnd()
      const label = copy.querySelector('span')
      try {
        await navigator.clipboard.writeText(text)
        label.textContent = '已复制'
      } catch {
        const range = document.createRange()
        range.selectNodeContents(code)
        const selection = getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        label.textContent = '已选中，请复制'
      }
      copy.classList.add('done')
      clearTimeout(timer)
      timer = setTimeout(() => {
        copy.classList.remove('done')
        label.textContent = figure.classList[1] || ''
      },1800)
    }
  }

  const dialog = get('dialog')
  const input = get('dialog input')
  const results = get('.results')
  let entries, selection
  function select(index) {
    const count = results.children.length
    if (!count) return
    results.children[selection]?.classList.remove('active')
    selection = (index + count) % count
    const active = results.children[selection]
    active.classList.add('active')
    active.scrollIntoView({block:'nearest'})
  }
  function search() {
    if (!entries) return
    const terms = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const matches = entries.map(entry => {
      const title = entry.title.toLowerCase()
      const text = (entry.chapter + ' ' + entry.text).toLowerCase()
      const score = terms.length ? terms.reduce((s,t) => s + (title === t ? 10 : title.includes(t) ? 5 :
        text.includes(t + ':') ? 4 : text.includes(t) ? 1 : -Infinity), 0)
        : Number(!entry.url.includes('#'))
      return {entry, score}
    }).filter(m => m.score > 0).sort((a,b) => b.score - a.score)
    results.replaceChildren()
    for (const {entry} of matches) {
      const a = document.createElement('a')
      a.href = entry.url
      const path = document.createElement('small')
      path.textContent = entry.group + (entry.chapter === entry.title ? '' : ' / ' + entry.chapter)
      a.append(path,entry.title)
      a.onclick = () => dialog.close()
      results.append(a)
    }
    if (matches.length) select(0)
    else results.textContent = '没有找到相关内容，试试「封面」或「导航」。'
  }
  async function openSearch() {
    menu(null)
    dialog.showModal()
    input.select()
    if (!entries) {
      results.textContent = '正在加载文档…'
      try {
        const response = await fetch('/docs/search.json')
        if (!response.ok) throw Error(response.status)
        entries = await response.json()
      } catch {
        results.textContent = '暂时无法读取索引，请重新打开搜索或使用章节菜单。'
        return
      }
    }
    search()
  }
  input.oninput = search
  input.onkeydown = e => {
    if (e.isComposing || !['Enter','ArrowUp','ArrowDown'].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'Enter') results.children[selection]?.click()
    else select(selection + (e.key === 'ArrowUp' ? -1 : 1))
  }
  get('.find').onclick = openSearch
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      openSearch()
    } else if (e.key === 'Escape' && !dialog.open) menu(null)
  })
})()
