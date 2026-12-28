(() => {
  const tips = document.getElementById('keyboard-tips')
  if (!tips) return

  // Disable only the theme's delayed key handler before DOMContentLoaded.
  // Its keyup callback cancels quick taps and it resets the preference on load.
  GLOBAL_CONFIG.shortcutKey = false
  window.anzhiyu_keyboard = localStorage.getItem('keyboardToggle') !== 'false'
  // The theme's console treats an unset preference as disabled.
  localStorage.setItem('keyboardToggle', String(window.anzhiyu_keyboard))
  const syncToggle = () => {
    const toggle = document.getElementById('consoleKeyboard')
    if (!toggle) return
    toggle.classList.toggle('on', window.anzhiyu_keyboard)
    toggle.setAttribute('aria-checked', String(window.anzhiyu_keyboard))
    const hint = document.querySelector('#console .desk-search kbd')
    if (hint) hint.hidden = !window.anzhiyu_keyboard
    toggle.title = window.anzhiyu_keyboard ? '关闭快捷键' : '开启快捷键'
  }
  syncToggle()
  document.addEventListener('pjax:complete', syncToggle)
  document.addEventListener('click', event => {
    if (event.target.closest('#consoleKeyboard')) {
      anzhiyu.keyboardToggle()
      syncToggle()
    }
  })

  let timer
  function hideTips() {
    clearTimeout(timer)
    tips.classList.remove('show')
  }
  function visit(path) {
    if (window.pjax) window.pjax.loadUrl(path)
    else location.assign(path)
  }
  const actions = {
    KeyK: () => {
      anzhiyu.keyboardToggle()
      syncToggle()
      anzhiyu.snackbarShow(window.anzhiyu_keyboard ? '已开启快捷键' : '已关闭快捷键，按 Shift + K 恢复')
    },
    KeyA: () => anzhiyu.switchConsole(),
    KeyD: () => document.getElementById('menu-darkmode').click(),
    KeyS: () => document.querySelector('#search-button > .search').click(),
    KeyR: () => toRandomPost(),
    KeyH: () => visit('/'),
    KeyL: () => visit('/link/'),
    KeyP: () => visit('/about/'),
    KeyI: () => anzhiyu.rightMenuToggle()
  }
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.repeat) return
    hideTips()
    if (event.key === 'Escape') {
      if (document.querySelector('#console.show')) anzhiyu.hideConsole()
      return
    }
    if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.isContentEditable || event.target.closest('input,textarea,select,dialog:not(#console),[role="textbox"]')) return
    if (!window.anzhiyu_keyboard && event.code !== 'KeyK') return
    if (event.key === 'Shift') {
      timer = setTimeout(() => tips.classList.add('show'), 320)
      return
    }
    const action = actions[event.code]
    if (!action) return
    event.preventDefault()
    window.rm?.hideRightMenu()
    if (event.code !== 'KeyA' && event.code !== 'KeyK' && document.querySelector('#console.show')) {
      anzhiyu.hideConsole()
    }
    action()
  })
  document.addEventListener('keyup', event => {
    if (event.key === 'Shift') hideTips()
  })
  document.addEventListener('pointerdown', hideTips)
  window.addEventListener('blur', hideTips)
})()
