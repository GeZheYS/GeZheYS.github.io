// Keep floating tools clear of the last contact on narrow screens.
const contactVisibility = new IntersectionObserver(([entry]) => {
  document.getElementById('rightside')?.classList.toggle('above-contacts', entry.isIntersecting)
})
function observeContacts() {
  contactVisibility.disconnect()
  const contacts = document.getElementById('footer_deal')
  if (contacts) contactVisibility.observe(contacts)
}
document.addEventListener('pjax:complete', observeContacts)
observeContacts()

// Keep a working mailto link when scripts or the native dialog API are unavailable.
document.addEventListener('click', async event => {
  const dialog = document.getElementById('gys-mail')
  if (!dialog?.showModal) return
  const address = dialog.querySelector('input')
  const feedback = dialog.querySelector('.mail-feedback')
  if (event.target.closest('a[aria-controls="gys-mail"]')) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    feedback.textContent = ''
    dialog.showModal()
  } else if (event.target.closest('#gys-mail .mail-copy')) {
    try {
      await navigator.clipboard.writeText(address.value)
      feedback.textContent = '邮箱地址已复制'
    } catch {
      address.focus()
      address.select()
      feedback.textContent = window.matchMedia('(pointer: coarse)').matches
        ? '请长按选中的邮箱地址，选择「复制」'
        : '请按 Ctrl + C 或 ⌘ + C 复制地址'
    }
  } else if (event.target === address) {
    address.select()
  }
})

// Delegate across PJAX replacements and keep the theme's built-in preference storage.
document.addEventListener('click', event => {
  if (event.target.closest('#card-wechat')) {
    document.getElementById('wechat-dialog')?.showModal()
  } else if (event.target.matches('#wechat-dialog, #gys-mail')) {
    const bounds = event.target.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) event.target.close()
  }
  if (event.target.closest('.gys-mode')) {
    const previous = window.Snackbar?.current
    document.querySelector('#console .darkmode_switchbutton')?.click()
    // The theme shows a full-width notice over the toggle during the click.
    const notice = window.Snackbar?.current
    if (notice && notice !== previous) notice.classList.add('gys-mode-notice')
  }
})

// While the dialog owns focus, let Escape close it without firing theme shortcuts.
document.addEventListener('keydown', event => {
  if (event.target.closest?.('#wechat-dialog[open], #gys-mail[open]')) event.stopPropagation()
})

function refreshBlogControls() {
  const bar = document.querySelector('#catalog-list')
  if (bar) {
    const next = document.querySelector('#category-bar-next')
    if (next) next.hidden = bar.scrollWidth <= bar.clientWidth + 1
  }
  const more = document.querySelector('#todayCard .banner-button')
  if (more && !more.hasAttribute('tabindex')) {
    more.setAttribute('tabindex', '0')
    more.setAttribute('role', 'button')
    more.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        more.click()
        document.querySelector('.topGroup .recent-post-item a')?.focus()
      }
    })
  }
}
window.addEventListener('load', refreshBlogControls)
window.addEventListener('resize', refreshBlogControls)
document.addEventListener('pjax:complete', refreshBlogControls)

function initNoticeReader() {
  const reader = document.getElementById('notice-reader')
  if (!reader || reader.dataset.ready) return
  reader.dataset.ready = 'true'
  const articles = [...reader.children]
  const buttons = [...document.querySelectorAll('#announcements .notice-index button')]
  const sync = () => {
    const atEnd = reader.scrollTop + reader.clientHeight >= reader.scrollHeight - 1
    const active = atEnd && reader.scrollTop > 0 ? articles.length - 1 :
      articles.findLastIndex(article => article.offsetTop <= reader.scrollTop + 16)
    buttons.forEach((button, i) => {
      if (i === active) button.setAttribute('aria-current', 'true')
      else button.removeAttribute('aria-current')
    })
  }
  reader.addEventListener('scroll', sync, { passive: true })
  sync()
}
// The new page can already be interactive before PJAX finishes loading its images.
document.addEventListener('click', event => {
  const button = event.target.closest('.notice-index button')
  if (!button) return
  initNoticeReader()
  const reader = document.getElementById('notice-reader')
  const index = [...button.parentElement.children].indexOf(button)
  reader.scrollTop = reader.children[index].offsetTop
  if (reader.getBoundingClientRect().top > window.innerHeight * .6) {
    reader.scrollIntoView({ block: 'nearest' })
  }
})
document.addEventListener('pjax:complete', initNoticeReader)
initNoticeReader()

// PJAX scrolls to the absolute offset, ignoring the sticky navigation bar.
document.addEventListener('pjax:complete', () => {
  if (!document.querySelector('#gys-updates, #announcements')) return
  requestAnimationFrame(() => {
    const entry = document.getElementById(location.hash.slice(1))
    if (entry?.matches('.gys-release, #announcements')) entry.scrollIntoView({ behavior: 'instant' })
  })
})
