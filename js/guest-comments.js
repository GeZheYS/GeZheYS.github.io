(() => {
  let previous
  function init() {
    previous?.abort()
    const root = document.querySelector('#guest-comments')
    if (!root) return
    const controller = new AbortController()
    previous = controller
    const form = root.querySelector('form')
    const input = form.elements.content
    const submit = form.querySelector('[type=submit]')
    const count = root.querySelector('[data-count]')
    const quote = root.querySelector('.guest-quote')
    const list = root.querySelector('.guest-list')
    const more = root.querySelector('.guest-more')
    const refresh = root.querySelector('[data-refresh]')
    const status = root.querySelector('.guest-status')
    const local = ['localhost', '127.0.0.1'].includes(location.hostname)
    const service = local ? '/api/guest-comments' : root.dataset.endpoint
    const thread = decodeURIComponent(location.pathname).replace(/\/index\.html$/, '/').replace(/\/+$/, '') + '/'
    let parent, moment, loading = false, posting = false
    const element = (tag, text, name) => {
      const el = document.createElement(tag)
      if (name) el.className = name
      el.textContent = text
      return el
    }
    const inform = (message, error = false) => {
      status.textContent = message
      status.classList.toggle('error', error)
    }
    if (!service) {
      inform('评论服务暂未连接，请稍后再试。', true)
      refresh.disabled = true
      return
    }
    async function request(payload, offset = 0) {
      const url = new URL(service, location.origin)
      url.searchParams.set('thread', thread)
      if (offset) url.searchParams.set('offset', String(offset))
      const res = await fetch(url, {
        method: payload ? 'POST' : 'GET',
        headers: payload ? { 'Content-Type': 'application/json' } : {},
        body: payload ? JSON.stringify(payload) : undefined,
        credentials: 'omit', referrerPolicy: 'no-referrer',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(18000)])
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      return data
    }
    const ownerPanel = root.querySelector('.guest-owner-panel')
    const ownerExit = ownerPanel.querySelector('button')
    const sessionKey = 'gys-owner-session'
    let ownerToken, checking = false
    function signedOut(message = '') {
      ownerToken = undefined
      try { sessionStorage.removeItem(sessionKey) } catch {}
      ownerPanel.hidden = true
      form.elements.nickname.readOnly = false
      form.elements.nickname.value = ''
      if (message) inform(message, true)
    }
    async function authenticate() {
      let proof
      if (location.hash.startsWith('#gys-login-')) {
        proof = location.hash.slice('#gys-login-'.length)
        history.replaceState(history.state, '', location.pathname + '#guest-comments')
      }
      let token
      try { token = sessionStorage.getItem(sessionKey) } catch {}
      if (!proof && !token) return
      checking = true
      ownerPanel.hidden = false
      ownerExit.hidden = true
      ownerPanel.querySelector('span').textContent = '正在验证博主身份…'
      update()
      try {
        if (proof) {
          const result = await request({version:2, action:'login', proof})
          token = result.token
          if (!token) throw Error('owner')
          sessionStorage.setItem(sessionKey, token)
        } else {
          await request({version:2, action:'check', ownerToken:token})
        }
        ownerToken = token
        form.elements.nickname.value = '歌元式'
        form.elements.nickname.readOnly = true
        ownerExit.hidden = false
        ownerPanel.querySelector('span').textContent = '正在以博主身份评论'
        if (proof) root.scrollIntoView({block:'start'})
      } catch {
        if (!controller.signal.aborted) signedOut('未能验证博主身份，请重新打开专属登录文件。')
      } finally {
        checking = false
        update()
      }
    }
    ownerExit.onclick = async () => {
      if (!ownerToken || posting || checking) return
      checking = true
      update()
      try {
        await request({version:2, action:'logout', ownerToken})
        signedOut()
        inform('已退出博主身份。')
      } catch (e) {
        if (e.message === 'owner') signedOut()
        else inform('退出未完成，请重试。', true)
      } finally {
        checking = false
        update()
      }
    }
    function reply(label, id, anchor) {
      parent = id
      moment = anchor
      quote.hidden = !label
      quote.querySelector('span').textContent = label || ''
      input.focus({ preventScroll: true })
      form.scrollIntoView({ block: 'center' })
    }
    root.closest('#gys-essay')?.addEventListener('click', e => {
      const button = e.target.closest('.moment-reply')
      if (!button) return
      const card = button.closest('.moment-card')
      reply('回复即刻 · ' + card.querySelector('p').textContent, null, card.id)
    })
    quote.querySelector('button').onclick = () => reply()
    const preview = form.querySelector('.guest-text')
    const attachment = form.querySelector('.guest-attachment')
    const picker = form.querySelector('[data-file]')
    const choose = form.querySelector('[data-choose]')
    const emoji = form.querySelector('[data-emoji]')
    const faces = form.querySelector('#guest-emojis')
    const viewer = root.querySelector('.guest-viewer')
    let photo = '', processing = false

    function toggle(button, open) {
      button.setAttribute('aria-expanded', String(open))
      root.querySelector('#' + button.getAttribute('aria-controls')).hidden = !open
    }
    root.querySelectorAll('[aria-controls]').forEach(button => {
      button.onclick = () => toggle(button, button.getAttribute('aria-expanded') !== 'true')
    })
    form.onkeydown = e => {
      if (e.key === 'Escape' && !faces.hidden) {
        toggle(emoji, false)
        input.focus()
      }
    }
    for (const face of '😀 😄 😁 😂 🤣 🥹 😊 😇 😉 😍 🥰 😋 😎 🤩 🥳 😘 🤗 🤔 🤭 🫡 😅 😭 😮 😴 🙃 🫠 😤 😳 🥺 🤯 👀 🐱 🐶 🐼 🌷 🍀 ☀️ 🌙 ⭐ 🌈 🔥 🎉 ❤️ 💡 👍 👏 🙏 🤝 🚀 ☕'.split(' ')) {
      const button = element('button', face)
      button.type = 'button'
      button.onclick = () => {
        if (posting) return
        const start = input.selectionStart, end = input.selectionEnd
        if (input.value.length - end + start + face.length > input.maxLength) return
        input.setRangeText(face, start, end, 'end')
        toggle(emoji, false)
        input.focus()
        input.oninput()
      }
      faces.append(button)
    }
    // A small, text-only Markdown subset. Never interpret HTML or embedded URLs.
    function format(container, text) {
      const pieces = text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g)
      const fragment = document.createDocumentFragment()
      pieces.forEach((part, index) => {
        if (index % 2 === 0) return fragment.append(part)
        const bold = part.startsWith('**')
        const tag = bold ? 'strong' : part.startsWith('*') ? 'em' : 'code'
        fragment.append(element(tag, part.slice(bold ? 2 : 1, bold ? -2 : -1)))
      })
      container.replaceChildren(fragment)
    }
    input.oninput = () => {
      count.textContent = input.value.length + '/' + input.maxLength
      format(preview, input.value)
      update()
    }
    form.oninput = () => update()
    choose.onclick = () => picker.click()
    const remove = form.querySelector('[data-remove]')
    function clearImage() {
      photo = ''
      attachment.hidden = true
      attachment.querySelector('img').removeAttribute('src')
      picker.value = ''
      update()
    }
    remove.onclick = clearImage
    async function addImage(file) {
      if (posting || processing || !file) return
      picker.value = ''
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        return inform('请选择一张不超过 5 MB 的 JPG、PNG 或 WebP 图片。', true)
      }
      processing = true
      update()
      inform('正在压缩图片…')
      const objectURL = URL.createObjectURL(file)
      try {
        const img = new Image()
        img.src = objectURL
        await img.decode()
        const w = img.naturalWidth, h = img.naturalHeight
        if (!w || !h || w * h > 25000000) throw Error()
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        for (const limit of [1280, 960, 720, 480, 320]) {
          const scale = Math.min(1, limit / Math.max(w, h))
          canvas.width = Math.max(1, Math.round(w * scale))
          canvas.height = Math.max(1, Math.round(h * scale))
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          const jpeg = canvas.toDataURL('image/jpeg', .8)
          if (jpeg.startsWith('data:image/jpeg;base64,') && jpeg.length < 218470) {
            photo = jpeg.split(',')[1]
            attachment.querySelector('img').src = jpeg
            attachment.hidden = false
            inform('图片已就绪，发送后立即公开。')
            return
          }
        }
        throw Error()
      } catch {
        inform('无法处理图片，请换用尺寸更小的 JPG、PNG 或 WebP。', true)
      } finally {
        URL.revokeObjectURL(objectURL)
        processing = false
        update()
      }
    }
    picker.onchange = () => addImage(picker.files[0])
    input.onpaste = e => {
      const file = e.clipboardData?.files[0]
      if (file) { e.preventDefault(); addImage(file) }
    }
    form.ondragover = e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault() }
    form.ondrop = e => {
      if (!e.dataTransfer.files.length) return
      e.preventDefault()
      addImage(e.dataTransfer.files[0])
    }
    viewer.onclick = () => viewer.close()
    viewer.onclose = () => viewer.querySelector('img').removeAttribute('src')

    function render(item) {
      const row = element('article', '', 'guest-item')
      const meta = element('div', '', 'guest-meta')
      const avatar = element('span', Array.from(item.nickname)[0], 'guest-avatar')
      avatar.setAttribute('aria-hidden', 'true')
      const name = element('strong', item.nickname)
      if (/^https?:\/\//i.test(item.website)) {
        const site = element('a', item.nickname)
        site.href = item.website
        site.target = '_blank'
        site.rel = 'noopener noreferrer nofollow ugc'
        site.title = '访问个人网站'
        name.replaceChildren(site)
      }
      const time = element('time', new Date(item.created_at).toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }))
      time.dateTime = item.created_at
      const respond = element('button', '回复')
      respond.type = 'button'
      respond.onclick = () => reply('回复 ' + item.nickname + ' · ' + item.content, item.id)
      if (item.is_owner === true) {
        const badge = element('span', '博主', 'guest-owner-badge')
        badge.title = '已验证博主身份'
        name.append(badge)
      }
      meta.append(avatar, name, time, respond)
      row.append(meta)
      if (item.moment) {
        const card = document.getElementById(item.moment)
        if (card?.matches('.moment-card')) {
          const link = element('a', '即刻 · ' + card.querySelector('p').textContent, 'guest-source')
          link.href = '#' + card.id
          row.append(link)
        }
      }
      const body = element('div', '', 'guest-text')
      format(body, item.content)
      if (/^(?:\p{Extended_Pictographic}\uFE0F?){1,3}$/u.test(item.content)) body.classList.add('guest-large-emoji')
      if (item.replying_to) body.prepend(element('span', '回复 ' + item.replying_to + '　'))
      row.append(body)
      if (item.has_photo) {
        const photoLink = element('button', '', 'guest-photo')
        photoLink.type = 'button'
        photoLink.setAttribute('aria-label','查看评论图片')
        const img = document.createElement('img')
        const src = new URL(service, location.origin)
        src.searchParams.set('thread', thread)
        src.searchParams.set('image', item.id)
        img.loading = 'lazy'
        img.alt = '评论配图'
        img.referrerPolicy = 'no-referrer'
        img.src = src.href
        photoLink.append(img)
        photoLink.onclick = () => {
          viewer.querySelector('img').src = img.src
          viewer.showModal()
        }
        row.append(photoLink)
      }
      const info = element('div', '', 'guest-context')
      let region = item.ip_location
      if (!region && item.country && Intl.DisplayNames) {
        try { region = new Intl.DisplayNames(['zh-CN'], {type:'region', fallback:'none'}).of(item.country) } catch {}
      }
      const place = element('span', 'IP 属地：' + (region || '未知'))
      place.title = '根据发评时的网络出口估算，可能与实际位置不同'
      info.append(place)
      for (const [label, value] of [['系统',item.os], ['浏览器',item.browser]]) {
        if (value) {
          const detail = element('span', value)
          detail.title = label
          info.append(detail)
        }
      }
      if (info.childElementCount) row.append(info)
      return row
    }
    const update = () => {
      refresh.disabled = more.disabled = loading || posting
      choose.disabled = remove.disabled = processing || posting
      ownerExit.disabled = checking || posting
      submit.disabled = checking || processing || posting || (!input.value.trim() && !photo) || !form.elements.nickname.value.trim()
      submit.textContent = posting ? '发送中…' : '发送'
    }
    async function read(append = false, feedback = '') {
      if (loading) return
      loading = true
      update()
      const offset = append ? list.children.length : 0
      if (!list.children.length) list.textContent = '正在读取评论…'
      try {
        const { total, items } = await request(null, offset)
        if (!append) list.replaceChildren()
        list.append(...items.map(render))
        if (!total) list.textContent = '还没有留言，来写下第一条吧。'
        root.querySelector('[data-total]').textContent = total
        more.hidden = list.children.length >= total || !items.length
        if (feedback || !status.textContent || status.textContent.includes('加载')) inform(feedback)
      } catch {
        if (!list.children.length) list.textContent = ''
        inform(feedback + '评论暂时无法加载，请点击刷新。', true)
      } finally {
        loading = false
        update()
      }
    }
    refresh.onclick = () => { currentRead = read() }
    more.onclick = () => { currentRead = read(true) }
    form.onsubmit = async e => {
      e.preventDefault()
      if (checking || posting || processing) return
      if (!input.value.trim() && !photo) return input.focus()
      if (!form.elements.nickname.value.trim()) return form.elements.nickname.focus()
      posting = true
      update()
      inform('')
      const payload = { ...Object.fromEntries(new FormData(form)), parent, moment, photo, ownerToken, version: 2 }
      for (const key of ['nickname', 'email', 'url']) payload[key] = payload[key].trim()
      if (payload.url && !/^https?:\/\//i.test(payload.url)) {
        inform('网址请以 https:// 或 http:// 开头。', true)
        posting = false
        update()
        return
      }
      input.readOnly = true
      try {
        const result = await request(payload)
        if (!result.published) throw Error('refresh')
        clearImage()
        input.value = ''
        input.oninput()
        quote.hidden = true
        parent = moment = null
        if (loading) await currentRead
        await read(false, '评论已公开。')
      } catch (error) {
        if (error.message === 'owner') {
          signedOut('博主身份已失效，评论未发送。请保存草稿后重新登录。')
          return
        }
        const errors = {
          rate: '发言太频繁，请稍后再试。',
          gone: '原评论已不可用，请取消回复后重试。',
          invalid: '请检查昵称、邮箱、网址和评论内容。网址请填写完整的 HTTP 或 HTTPS 地址。',
          photo: '图片格式不支持，请更换图片。',
          capacity: '评论图片空间暂满，请移除图片后发送文字。',
          refresh: '评论区已升级，请保存草稿并刷新页面。'
        }
        inform(errors[error.message] || '暂时无法确认发表结果，内容已保留。请先刷新评论。', true)
      } finally {
        input.readOnly = false
        posting = false
        update()
      }
    }
    authenticate()
    let currentRead = read()
  }
  document.addEventListener('pjax:complete', init)
  init()
})()
