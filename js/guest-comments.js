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
    input.oninput = () => { count.textContent = input.value.length + ' / 500' }

    function render(item) {
      const row = element('article', '', 'guest-item')
      const meta = element('div', '', 'guest-meta')
      const name = element('strong', item.nickname)
      const time = element('time', new Date(item.created_at).toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }))
      time.dateTime = item.created_at
      const respond = element('button', '回复')
      respond.type = 'button'
      respond.onclick = () => reply('回复 ' + item.nickname + ' · ' + item.content, item.id)
      meta.append(name, time, respond)
      row.append(meta)
      if (item.moment) {
        const card = document.getElementById(item.moment)
        if (card?.matches('.moment-card')) {
          const link = element('a', '即刻 · ' + card.querySelector('p').textContent, 'guest-source')
          link.href = '#' + card.id
          row.append(link)
        }
      }
      const body = element('p', item.content)
      if (item.replying_to) body.prepend(element('span', '回复 ' + item.replying_to + '　'))
      row.append(body)
      return row
    }
    const update = () => {
      refresh.disabled = more.disabled = submit.disabled = loading || posting
      submit.textContent = posting ? '正在发表…' : '发表评论'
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
        inform(feedback)
      } catch {
        if (!list.children.length) list.textContent = ''
        inform(feedback + '评论暂时无法加载，请点击刷新。', true)
      } finally {
        loading = false
        update()
      }
    }
    refresh.onclick = () => read()
    more.onclick = () => read(true)
    form.onsubmit = async e => {
      e.preventDefault()
      if (loading || posting) return
      if (!input.value.trim()) return input.focus()
      posting = true
      update()
      inform('')
      const payload = { ...Object.fromEntries(new FormData(form)), parent, moment }
      input.readOnly = true
      try {
        const result = await request(payload)
        input.value = ''
        input.oninput()
        quote.hidden = true
        parent = moment = null
        if (result.published) await read(false, '评论已公开。')
        else inform('评论已提交，审核通过后会公开显示。')
      } catch (error) {
        const errors = {
          rate: '发言太频繁，请稍后再试。',
          gone: '原评论已不可用，请取消回复后重试。',
          invalid: '请检查昵称和评论内容。'
        }
        inform(errors[error.message] || '暂时无法确认发表结果，内容已保留。请先刷新评论。', true)
      } finally {
        input.readOnly = false
        posting = false
        update()
      }
    }
    read()
  }
  document.addEventListener('pjax:complete', init)
  init()
})()
