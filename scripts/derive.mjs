import katex from 'katex'
import { escape } from './common.mjs'
export function derivation({ steps }) {
  if (!Array.isArray(steps) || !steps.length) throw Error('derive 需要非空 steps')
  return (
    '<div class="derivation">' +
    steps
      .map(({ tex, note }, i) => {
        if (typeof tex !== 'string' || !tex.trim()) throw Error('derive 每步需要 tex')
        const source = tex.replace(/<<(.+?)>>/g, (_, s) => '\\htmlClass{math-change}{' + s + '}')
        const math = katex.renderToString(source, {
          displayMode: true,
          throwOnError: true,
          strict: 'ignore',
          trust: (ctx) => ctx.command === '\\htmlClass' && ctx.class === 'math-change',
        })
        return `<div class="proof-step${i ? ' fragment' : ''}"><span>${String(i + 1).padStart(2, '0')}</span>${math}<div>${escape(note || '')}</div></div>`
      })
      .join('') +
    '</div>'
  )
}
