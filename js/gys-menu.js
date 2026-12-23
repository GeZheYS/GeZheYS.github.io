(() => {
  const menu = document.getElementById('rightMenu')
  if (!menu || !menu.classList.contains('gys-menu')) return
  const groups = menu.querySelectorAll('[data-context]')
  let selected = ''
  let url = ''
  let previousFocus

  function close() {
    if (menu.hidden) return
    const restore = menu.contains(document.activeElement)
    menu.hidden = true
    if (restore) previousFocus?.focus({ preventScroll: true })
    previousFocus = null
    selected = url = ''
  }

  function open(event) {
    const target = event.target
    close()
    if (event.defaultPrevented || event.shiftKey || event.pointerType === 'touch' ||
        innerWidth <= 768 || target.isContentEditable ||
        target.closest('input,textarea,select,video,audio,dialog,#rightMenu,[role="textbox"]')) return

    const selection = window.getSelection()
    if (selection?.rangeCount && !selection.isCollapsed && selection.containsNode(target, true)) {
      selected = selection.toString()
    }
    const image = target.closest('img')
    const href = image ? image.currentSrc || image.src : target.closest('a[href]')?.href
    if (typeof href === 'string' && /^https?:\/\//i.test(href)) url = href
    const context = selected.trim() ? 'text' : url ? (image ? 'image' : 'link') : 'page'
    event.preventDefault()
    previousFocus = document.activeElement
    for (const group of groups) group.hidden = group.dataset.context !== context
    menu.hidden = false
    const { clientWidth, clientHeight } = document.documentElement
    menu.style.left = Math.max(6, Math.min(event.clientX, clientWidth - menu.offsetWidth - 6)) + 'px'
    menu.style.top = Math.max(6, Math.min(event.clientY, clientHeight - menu.offsetHeight - 6)) + 'px'
    menu.scrollTop = 0
    if (event.button !== 2) menu.querySelector('button').focus({ preventScroll: true })
  }

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value)
      anzhiyu.snackbarShow('已复制到剪贴板')
    } catch {
      anzhiyu.snackbarShow('无法访问剪贴板，请按住 Shift 右键复制')
    }
  }

  async function download(src) {
    try {
      const response = await fetch(src)
      if (!response.ok) throw Error('Image unavailable')
      const file = await response.blob()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = decodeURIComponent(new URL(src).pathname.split('/').pop()) || 'image'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch {
      anzhiyu.snackbarShow('图片无法直接下载，请按住 Shift 右键另存为')
    }
  }

  function search(text) {
    // The theme treats keywords as regular expressions and renders them in HTML.
    const words = text.match(/[\p{L}\p{N}_-]+/gu)
    const input = document.querySelector('#local-search-input input')
    input.value = words ? words.slice(0, 12).join(' ').slice(0, 120) : ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  // Keep the selection intact until its command has run.
  menu.addEventListener('mousedown', event => event.preventDefault())
  menu.addEventListener('click', event => {
    const item = event.target.closest('[role="menuitem"]')
    if (!item) return
    // The theme handles dark mode and opens its search dialog on the button itself.
    switch (item.id) {
      case 'menu-backward': history.back(); break
      case 'menu-forward': history.forward(); break
      case 'menu-refresh': location.reload(); break
      case 'menu-top': window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); break
      case 'menu-randomPost': toRandomPost(); break
      case 'menu-copy': copy(location.href); break
      case 'menu-copytext': copy(selected); break
      case 'menu-copylink':
      case 'menu-copyimg': copy(url); break
      case 'menu-newwindow':
      case 'menu-newwindowimg': window.open(url, '_blank', 'noopener,noreferrer'); break
      case 'menu-downloadimg': download(url); break
      case 'menu-search': search(selected); break
      case 'menu-searchBaidu': window.open('https://www.baidu.com/s?wd=' + encodeURIComponent(selected.trim()), '_blank', 'noopener,noreferrer'); break
    }
    close()
  })

  document.addEventListener('keydown', event => {
    if (menu.hidden) return
    if (event.key === 'Tab') return close()
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      return close()
    }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    const items = [...menu.querySelectorAll('[role="menuitem"]')].filter(el => el.offsetHeight)
    const index = items.indexOf(document.activeElement)
    const step = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1
    items[((index < 0 && step < 0 ? 0 : index) + step + items.length) % items.length].focus()
  }, true)
  document.addEventListener('pointerdown', event => {
    if (!menu.contains(event.target)) close()
  }, true)
  document.addEventListener('scroll', event => {
    if (!menu.contains(event.target)) close()
  }, true)
  for (const name of ['blur', 'resize', 'pagehide', 'pjax:send']) window.addEventListener(name, close)

  // Keep the theme controls compatible without replacing browser event handlers.
  window.rm = { hideRightMenu: close, downloadimging: false }
  let enabled = true
  anzhiyu.rightMenuToggle = () => {
    close()
    enabled = !enabled
    anzhiyu.snackbarShow(enabled ? '已切换到博客右键菜单' : '已切换到浏览器右键菜单')
  }
  document.addEventListener('contextmenu', event => {
    if (enabled) open(event)
  })
})()
