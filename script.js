const copyButton = document.querySelector('[data-copy-url]')
const statusNode = document.querySelector('.copy-status')
const publicUrlNode = document.querySelector('#public-url')

copyButton?.addEventListener('click', async () => {
  const url = publicUrlNode?.textContent?.trim() || window.location.href

  try {
    await navigator.clipboard.writeText(url)
    if (statusNode) statusNode.textContent = '公开链接已复制。'
  } catch {
    if (statusNode) statusNode.textContent = '复制失败，请手动选中链接。'
  }
})
