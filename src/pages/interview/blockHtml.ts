export const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const buildBlockHtml = (title: string, html: string) =>
  `<div class="block-editor-title" data-block-title>${escapeHtml(title)}</div>` +
  `<div class="block-editor-body" data-block-body>${html || '<p><br></p>'}</div>`

export function readBlockContent(el: HTMLElement) {
  const titleEl = el.querySelector<HTMLElement>('[data-block-title]')
  const bodyEl = el.querySelector<HTMLElement>('[data-block-body]')
  return {
    title: (titleEl?.textContent || '').replace(/\n/g, ' '),
    html: bodyEl?.innerHTML || '',
  }
}
