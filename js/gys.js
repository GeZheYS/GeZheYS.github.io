// Delegate across PJAX replacements and keep the theme's built-in preference storage.
document.addEventListener('click', event => {
  if (event.target.closest('#card-wechat')) {
    document.getElementById('wechat-dialog')?.showModal()
  } else if (event.target.id === 'wechat-dialog') {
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
  if (event.target.closest?.('#wechat-dialog[open]')) event.stopPropagation()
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

// PJAX scrolls to the absolute offset, ignoring the sticky navigation bar.
document.addEventListener('pjax:complete', () => {
  if (!document.getElementById('gys-updates')) return
  requestAnimationFrame(() => {
    const entry = document.getElementById(location.hash.slice(1))
    if (entry?.matches('.gys-release')) entry.scrollIntoView({ behavior: 'instant' })
  })
})
