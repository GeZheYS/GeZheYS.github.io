(() => {
  const room = document.getElementById('love-room')
  const body = room?.querySelector('#hexo-blog-encrypt')
  if (!body || room.dataset.ready) return
  room.dataset.ready = 'true'
  const password = body.querySelector('#hbePass')
  const open = room.querySelector('.room-open')
  if (password) {
    password.placeholder = '输入小屋密码'
    password.setAttribute('aria-label', '小屋密码')
    password.autocomplete = 'current-password'
    password.enterKeyHint = 'go'
    open.onclick = () => {
      password.focus()
      // Keep the installed plugin responsible for validation, storage and relocking.
      if (password.value) password.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true
      }))
    }
  }

  const viewer = room.querySelector('.room-viewer')
  const photo = viewer.querySelector('img')
  let album, current
  function display(index) {
    current = (index + album.length) % album.length
    const image = album[current]
    photo.src = image.currentSrc || image.src
    photo.alt = '相册照片 ' + (current + 1)
    viewer.querySelector('output').value = (current + 1) + ' / ' + album.length
    if (!viewer.open) viewer.showModal()
  }
  viewer.querySelector('.room-exit').onclick = () => viewer.close()
  viewer.querySelector('.room-next').onclick = () => display(current + 1)
  viewer.querySelector('.room-prev').onclick = () => display(current - 1)
  viewer.onkeydown = e => {
    if (e.key === 'ArrowLeft') display(current - 1)
    if (e.key === 'ArrowRight') display(current + 1)
  }
  viewer.onclick = e => { if (e.target === viewer) viewer.close() }
  let start
  viewer.ontouchstart = e => { start = e.touches.length === 1 ? e.touches[0] : null }
  viewer.ontouchmove = e => { if (e.touches.length > 1) start = null }
  viewer.ontouchend = e => {
    if (!start || e.touches.length) return
    const dx = e.changedTouches[0].clientX - start.clientX
    const dy = e.changedTouches[0].clientY - start.clientY
    if (Math.abs(dx) > Math.max(50, Math.abs(dy))) display(current + (dx > 0 ? -1 : 1))
    start = null
  }

  function reveal() {
    const counter = body.querySelector('.room-elapsed')
    const lock = body.querySelector('.hbe-button')
    if (!counter || !lock) return
    observer.disconnect()
    open.onclick = null
    if (password) password.value = ''
    room.classList.add('unlocked')
    const cover = room.querySelector('.room-entry')
    cover.replaceChildren(counter, lock)
    lock.textContent = '重新上锁'
    const since = Date.parse(counter.dataset.since + 'T00:00:00+08:00')
    function tick() {
      const seconds = Math.floor((Date.now() - since) / 1000)
      const time = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
      counter.textContent = '相伴 ' + Math.floor(seconds / 86400) + ' 天　' + time.map(v => String(v).padStart(2, '0')).join(' : ')
      if (counter.isConnected) setTimeout(tick, 1000)
    }
    tick()
    for (const group of body.querySelectorAll('details')) {
      const pictures = Array.from(group.querySelectorAll('img'))
      if (!pictures.length) continue
      group.classList.add('room-album')
      const count = document.createElement('small')
      count.textContent = pictures.length + ' 张'
      group.querySelector('summary').append(count)
      const grid = document.createElement('div')
      grid.className = 'room-grid'
      pictures.forEach((image, index) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.setAttribute('aria-label', '查看照片 ' + (index + 1))
        image.classList.add('no-lightbox')
        image.loading = 'lazy'
        image.alt = '照片 ' + (index + 1)
        button.append(image)
        button.onclick = () => {
          album = pictures
          display(index)
        }
        grid.append(button)
      })
      group.querySelector('.content').replaceChildren(grid)
    }
  }
  // Works both on manual entry and when the plugin restores a previous session.
  const observer = new MutationObserver(reveal)
  observer.observe(body, { childList: true })
  reveal()
})()
