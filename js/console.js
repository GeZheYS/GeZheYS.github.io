(() => {
  const threads = [['/essay/', '即刻'], ['/comments/', '留言板']]
  const date = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' })
  const panel = () => document.querySelector('dialog#console')
  const text = (tag, value) => {
    const node = document.createElement(tag)
    node.textContent = value
    return node
  }

  function preview({ item, path, title }) {
    const link = document.createElement('a')
    link.href = path + '#guest-comments'
    const meta = document.createElement('div')
    const time = text('time', date.format(new Date(item.created_at)))
    time.dateTime = item.created_at
    meta.append(text('strong', item.nickname), text('small', title), time)
    const avatar = text('span', Array.from(item.nickname)[0])
    avatar.setAttribute('aria-hidden', 'true')
    if (item.is_owner === true) avatar.className = 'desk-owner'
    link.append(avatar, meta, text('p', (item.content || '').trim().slice(0, 140) || '分享了一张图片'))
    return link
  }

  // Query only the two public discussion spaces, and only when the panel opens.
  async function refresh(desk) {
    const list = desk.querySelector('.desk-feed')
    const button = desk.querySelector('.desk-refresh')
    if (button.disabled) return
    button.disabled = true
    button.textContent = '读取中…'
    list.setAttribute('aria-busy', 'true')
    const local = ['localhost', '127.0.0.1'].includes(location.hostname)
    const results = await Promise.allSettled(threads.map(async ([path, title]) => {
      const url = new URL(local ? '/api/guest-comments' : desk.dataset.endpoint, location.origin)
      url.searchParams.set('thread', path)
      const res = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw Error('comments unavailable')
      const { items } = await res.json()
      return items.map(item => ({ item, path, title }))
    }))
    const recent = results.flatMap(result => result.value || [])
      .sort((a, b) => Date.parse(b.item.created_at) - Date.parse(a.item.created_at)).slice(0, 3)
    const failed = results.some(result => result.status === 'rejected')
    list.replaceChildren(...recent.map(preview))
    if (!recent.length) {
      list.append(text('p', failed ? '暂时无法读取评论，请稍后重试。' : '还没有评论，来留言板聊聊吧。'))
    }
    if (!failed) list.dataset.updated = Date.now()
    list.removeAttribute('aria-busy')
    button.textContent = failed ? '重试' : '刷新'
    button.disabled = false
  }

  function sync(desk) {
    const html = document.documentElement
    desk.querySelector('.darkmode_switchbutton').setAttribute('aria-checked', String(html.dataset.theme === 'dark'))
    desk.querySelector('#consoleHideAside').setAttribute('aria-checked', String(!html.classList.contains('hide-aside')))
    desk.querySelector('#consoleKeyboard').setAttribute('aria-checked', String(window.anzhiyu_keyboard))
    desk.querySelector('kbd').hidden = !window.anzhiyu_keyboard
  }

  // PJAX replaces the entire header, including this dialog and its trigger.
  anzhiyu.showConsole = () => {
    const desk = panel()
    if (!desk || desk.open) return
    window.rm?.hideRightMenu()
    sync(desk)
    desk.classList.add('show')
    document.getElementById('center-console').setAttribute('aria-expanded', 'true')
    desk.showModal()
    desk.scrollTop = 0
    const updated = desk.querySelector('.desk-feed').dataset.updated
    if (!updated || Date.now() - Number(updated) > 60000) refresh(desk)
  }
  anzhiyu.hideConsole = () => {
    const desk = panel()
    if (!desk?.open) return
    desk.classList.remove('show')
    document.getElementById('center-console').setAttribute('aria-expanded', 'false')
    desk.close()
  }
  anzhiyu.switchConsole = () => panel()?.open ? anzhiyu.hideConsole() : anzhiyu.showConsole()
  document.addEventListener('pjax:send', anzhiyu.hideConsole)
  document.addEventListener('cancel', event => {
    if (event.target === panel()) anzhiyu.hideConsole()
  }, true)
  document.addEventListener('click', event => {
    const target = event.target
    if (target.closest('#center-console')) return anzhiyu.switchConsole()
    const desk = target.closest('dialog#console[open]')
    if (!desk) return
    if (target === desk) {
      const box = desk.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) anzhiyu.hideConsole()
    } else if (target.closest('.desk-close, a')) anzhiyu.hideConsole()
    else if (target.closest('.desk-refresh')) refresh(desk)
    else if (target.closest('.desk-search')) {
      anzhiyu.hideConsole()
      document.querySelector('#search-button .search').click()
    } else if (target.closest('[role="switch"]')) {
      if (target.closest('#consoleHideAside')) anzhiyu.hideAsideBtn()
      sync(desk)
    }
  })
})()
