(() => {
  let cleanup
  function start() {
    cleanup?.()
    const bar = document.querySelector('.gys-note')
    const page = document.getElementById('gys-essay')
    if (bar) {
      const slides = [...bar.querySelectorAll('.moment-teaser')]
      let current = 0
      const next = () => {
        slides[current].hidden = true
        current = (current + 1) % slides.length
        slides[current].hidden = false
      }
      bar.querySelector('button')?.addEventListener('click', next)
      const timer = setInterval(() => {
        if (slides.length > 1 && !document.hidden && !bar.matches(':hover, :focus-within') &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches) next()
      }, 5000)
      cleanup = () => clearInterval(timer)
    }
    if (!page) return
    const grid = page.querySelector('.moment-grid')
    const cards = [...grid.querySelectorAll('.moment-card')]
    const layout = () => {
      const heights = cards.map(card => card.firstElementChild.getBoundingClientRect().height)
      grid.classList.add('stacked')
      cards.forEach((card, i) => { card.style.gridRowEnd = 'span ' + Math.ceil((heights[i] + 18) / 2) })
    }
    const observer = new ResizeObserver(layout)
    cards.forEach(card => {
      observer.observe(card.firstElementChild)
      const time = card.querySelector('time')
      const dayInChina = ms => Math.floor((ms + 8 * 3600000) / 86400000)
      const days = dayInChina(Date.now()) - dayInChina(Date.parse(time.dateTime))
      if (days >= 0) time.textContent = days === 0 ? '今天' : days < 30 ? days + ' 天前' : days < 365 ? Math.floor(days / 30) + ' 个月前' : Math.floor(days / 365) + ' 年前'
    })
    layout()
    requestAnimationFrame(() => {
      const dest = document.getElementById(location.hash.slice(1))
      if (dest?.matches('.moment-card')) {
        dest.classList.add('highlight')
        dest.scrollIntoView({ behavior: 'instant', block: 'center' })
      }
    })

    const viewer = page.querySelector('dialog')
    const photo = viewer.querySelector('img')
    let photos = [], position = 0
    function show(step) {
      position = (position + step + photos.length) % photos.length
      photo.src = photos[position].href
      photo.alt = photos[position].querySelector('img').alt
      viewer.querySelector('output').value = (position + 1) + ' / ' + photos.length
      viewer.querySelectorAll('button:not([data-step="close"])').forEach(b => { b.hidden = photos.length === 1 })
      if (!viewer.open) viewer.showModal()
    }
    viewer.addEventListener('click', e => {
      const step = e.target.closest('button')?.dataset.step
      if (e.target === viewer || step === 'close') viewer.close()
      else if (step) show(Number(step))
    })
    viewer.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') show(e.key === 'ArrowLeft' ? -1 : 1)
    })
    let touchX
    viewer.addEventListener('touchstart', e => { touchX = e.touches[0].clientX }, { passive: true })
    viewer.addEventListener('touchend', e => {
      const distance = touchX - e.changedTouches[0].clientX
      if (Math.abs(distance) > 60) show(distance > 0 ? 1 : -1)
    })
    const form = page.querySelector('#moment-message form')
    const quote = form.querySelector('.moment-quote')
    const text = form.querySelector('textarea')
    const url = id => location.origin + '/essay/#' + id
    let reply
    page.addEventListener('click', async e => {
      const image = e.target.closest('.moment-images a')
      const copy = e.target.closest('[data-copy]')
      if (image && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault()
        photos = [...image.parentNode.querySelectorAll('a')]
        position = photos.indexOf(image)
        show(0)
      } else if (copy) {
        const link = url(copy.dataset.copy)
        try {
          await navigator.clipboard.writeText(link)
          anzhiyu.snackbarShow('已复制这条即刻的链接')
        } catch { window.prompt('复制这条即刻的链接', link) }
      } else if (e.target.closest('.moment-reply')) {
        e.preventDefault()
        reply = e.target.closest('.moment-card')
        quote.querySelector('span').textContent = reply.querySelector('p').textContent
        quote.hidden = false
        text.focus({ preventScroll: true })
        form.scrollIntoView({ block: 'center' })
      }
    })
    quote.querySelector('button').addEventListener('click', () => {
      reply = null
      quote.hidden = true
      text.focus()
    })
    form.addEventListener('submit', e => {
      e.preventDefault()
      const body = text.value.trim()
      if (!body) return text.focus()
      const context = reply ? '\n\n回复：' + quote.querySelector('span').textContent.slice(0, 160) + '\n' + url(reply.id) : ''
      location.href = form.action + '?subject=' + encodeURIComponent('回复歌元式的即刻') + '&body=' + encodeURIComponent(body + context)
    })
    cleanup = () => observer.disconnect()
  }
  document.addEventListener('pjax:complete', start)
  start()
})()
