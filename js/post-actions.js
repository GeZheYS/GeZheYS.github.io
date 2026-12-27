// Delegate so that the current article owns its links after a PJAX navigation.
(() => {
  function selectTip(button) {
    const panel = button.closest('dialog')
    for (const tab of panel.querySelectorAll('[data-tip]')) {
      tab.setAttribute('aria-pressed', String(button === tab))
    }
    const link = panel.querySelector('.tip-image')
    const image = link.querySelector('img')
    link.href = button.dataset.tip
    image.alt = button.textContent + '收款码'
    if (image.src !== link.href) {
      // Don't show the previous payment code while switching platforms.
      const next = image.cloneNode(false)
      next.src = link.href
      image.replaceWith(next)
    }
  }

  function prepare(panel, tools) {
    const message = panel.querySelector('.panel-message')
    if (message) message.textContent = ''
    const current = panel.querySelector('[data-tip][aria-pressed="true"]')
    if (current) selectTip(current)
    const account = panel.querySelector('.panel-account img')
    if (account && !account.src) account.src = account.dataset.src
    const qr = panel.querySelector('.panel-qr')
    if (!qr) return
    panel.querySelector('[data-native-share]').hidden = typeof navigator.share !== 'function'
    if (!qr.hasChildNodes()) {
      try {
        new QRCode(qr, {text: tools.dataset.url, width: 300, height: 300, correctLevel: QRCode.CorrectLevel.M})
      } catch {
        qr.replaceChildren()
      }
      qr.hidden = qr.nextElementSibling.hidden = !qr.hasChildNodes()
    }
  }

  document.addEventListener('click', async event => {
    const tools = event.target.closest('#post-tools')
    if (!tools) return
    const opener = event.target.closest('button[aria-controls]')
    if (opener) {
      const panel = document.getElementById(opener.getAttribute('aria-controls'))
      prepare(panel, tools)
      panel.showModal()
      return
    }
    const panel = event.target.closest('dialog.article-panel')
    if (!panel) return
    const message = panel.querySelector('.panel-message')
    if (event.target === panel) {
      const box = panel.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) panel.close()
    } else if (event.target.matches('[data-tip]')) {
      selectTip(event.target)
    } else if (event.target.matches('input')) {
      event.target.select()
    } else if (event.target.matches('[data-copy-address]')) {
      const field = panel.querySelector('input')
      try {
        await navigator.clipboard.writeText(field.value)
        message.textContent = panel.id === 'action-share' ? '文章链接已复制' : 'RSS 订阅地址已复制'
      } catch {
        field.focus()
        field.select()
        message.textContent = '请手动复制选中的地址'
      }
    } else if (event.target.matches('[data-native-share]')) {
      try {
        await navigator.share({ title: tools.dataset.title, url: tools.dataset.url })
      } catch (error) {
        if (error.name !== 'AbortError') message.textContent = '系统分享不可用，请复制文章链接'
      }
    }
  })
})()
