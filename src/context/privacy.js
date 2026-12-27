import { createHash } from 'node:crypto'

// Stable local references, not an anonymity guarantee. Never export filenames or raw IDs.
export function alias(prefix, value) {
  return prefix + '_' + createHash('sha256').update(String(value)).digest('hex').slice(0, 16)
}

// Mask before matching and clipping to avoid leaking parts of a recognized secret.
export function mask(text) {
  return text
    .replace(
      /\x1b\[[0-?]*[ -/]*[@-~]|[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gu,
      '',
    )
    .replace(/<think(?:ing)?>[\s\S]*?(?:<\/think(?:ing)?>|$)/gi, '[hidden]')
    .replace(/(?:```|~~~)[\s\S]*?(?:```|~~~|$)|`[^`\n]+`/g, '[code]')
    .replace(
      /-----BEGIN [^-\n]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-\n]*PRIVATE KEY-----|$)/gi,
      '[secret]',
    )
    .replace(/\b(?:https?|ssh|file):\/\/[^\s<>"']+/gi, '[url]')
    .replace(/(?:bearer|basic)\s+[\w.+/=~-]+/gi, '[secret]')
    .replace(
      /(?:\b[\w.-]{0,64}(?:password|passwd|secret|token|api[_-]?key|authorization|cookie)|密码|密钥)["']?\s*[:=]\s*(?:"[^"\n]*"|'[^'\n]*'|[^\n,，;]+)/gi,
      '[secret]',
    )
    .replace(
      /\b(?:sk-|gh[opusr]_|github_pat_|npm_|xox[baprs]-|AKIA)[\w-]{6,}|[A-Za-z0-9+/=_-]{48,}/g,
      '[secret]',
    )
    .replace(/[\w.+-]{1,96}@[\w.-]+\.[a-z]{2,}/gi, '[email]')
    .replace(
      /(?:[A-Za-z]:[\\/]|~?\/(?:Users|home|private|var|tmp|opt|root|mnt|etc|srv|workspace|Volumes)\/)[^\s<>"']+/gi,
      '[path]',
    )
    .replace(/(?:\+?86[- ]?)?1[3-9]\d{9}\b|\+\d[\d ()-]{8,}\d/g, '[phone]')
    .replace(/\s+/g, ' ')
    .trim()
}
export function excerpt(text, chars, at = 0) {
  const start = Math.max(0, at - Math.floor(chars / 3))
  const end = start + chars
  // Preserve whole surrogate pairs at UTF-16 boundaries.
  const left = start + Number(/[\uDC00-\uDFFF]/.test(text[start]))
  const right = end - Number(/[\uD800-\uDBFF]/.test(text[end - 1]))
  return {
    text: (start ? '…' : '') + text.slice(left, right) + (end < text.length ? '…' : ''),
    truncated: start > 0 || end < text.length,
  }
}
