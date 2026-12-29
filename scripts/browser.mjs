import { measurePage, writeQuality } from './quality.mjs'
import { chromium } from 'playwright-core'
import { copyFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { build } from './build.mjs'

const mode = process.argv[2]
const decks = build()
const audit = []
const launch = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
const browser = await chromium.launch(launch)
try {
  for (const { slides, meta, slug, minutes, preview, isDefault, plan } of decks) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
    const issues = []
    page.on('pageerror', (err) => issues.push(err.message))
    page.on('requestfailed', (r) => {
      if (r.resourceType() !== 'media') issues.push('资源加载失败 ' + r.url().slice(0, 110))
    })
    const url = pathToFileURL('dist/' + preview)
    if (mode === 'pdf') url.searchParams.set('paper', '')
    await page.goto(url.href)
    await page.waitForFunction(() => window.ready)
    await page.evaluate(() => document.fonts.ready)
    if (mode === 'pdf') {
      mkdirSync('exports', { recursive: true })
      await page.evaluate(async () => {
        for (const video of document.querySelectorAll('video')) {
          if (!video.poster) continue
          const img = new Image()
          img.src = video.poster
          img.style.cssText = video.style.cssText
          video.replaceWith(img)
          await img.decode()
        }
      })
      await page.pdf({
        path: 'exports/' + slug + '.pdf',
        preferCSSPageSize: true,
        printBackground: true,
        margin: { top: 0, bottom: 0, left: 0, right: 0 },
      })
      if (isDefault && minutes) copyFileSync('exports/' + slug + '.pdf', 'exports/' + meta.file + '.pdf')
      console.log('exports/' + slug + '.pdf')
    } else {
      await page.evaluate(() => Reveal.configure({ transition: 'none' }))
      for (let i = 0; i < slides.length; i++) {
        const errors = await page.evaluate(async (i) => {
          Reveal.slide(i, 0, 999)
          await document.fonts.ready
          const sheet = document.querySelector('.slides > section.present')
          const errors = []
          for (const el of sheet.querySelectorAll('img')) {
            try {
              await el.decode()
            } catch {
              errors.push('图片无法加载 ' + el.getAttribute('src'))
            }
          }
          const video = sheet.querySelector('video[data-autoplay]')
          if (video) {
            if (!video.poster) errors.push('视频缺少 PDF 封面图')
            try {
              await Promise.race([
                video.play(),
                new Promise((_, reject) => setTimeout(() => reject(Error('等待播放超时')), 6000)),
              ])
            } catch (e) {
              errors.push('视频无法播放 ' + e.message)
            }
          }
          if ([...document.querySelectorAll('.slides video')].some((v) => !sheet.contains(v) && !v.paused))
            errors.push('隐藏页视频仍在播放')
          if (location.hash !== '#' + (sheet.id || i + 1)) errors.push('页码不同步')
          const outline = sheet.querySelector('.outline')
          if (
            outline &&
            (outline.scrollHeight > outline.clientHeight + 1 || outline.scrollWidth > outline.clientWidth + 1)
          )
            errors.push('封面目录过长')
          const rect = (e) => e.getBoundingClientRect()
          const paper = sheet.querySelector('.paper'),
            bottom = rect(sheet).bottom
          const footer = sheet.querySelector('footer')
          const body = sheet.querySelector('.body')
          const header = sheet.querySelector('header')
          // Transforms can extend scrollWidth beyond the source column. Check
          // positioned images against the slide, then measure normal flow.
          const placed = []
          for (const img of paper.querySelectorAll('img')) {
            if (!img.style.scale || !img.getClientRects().length) continue
            const r = rect(img),
              bounds = rect(sheet)
            if (
              r.left < bounds.left - 1 ||
              r.right > bounds.right + 1 ||
              r.top < bounds.top - 1 ||
              r.bottom > bounds.bottom + 1
            )
              errors.push('图片超出画布')
            placed.push([img, img.style.cssText])
            img.style.removeProperty('translate')
            img.style.removeProperty('scale')
          }
          if (
            paper.scrollHeight > paper.clientHeight + 1 ||
            paper.scrollWidth > paper.clientWidth + 1 ||
            (footer && rect(footer).bottom > bottom)
          )
            errors.push('页面溢出')
          if (footer && footer.scrollWidth > footer.clientWidth + 1) errors.push('章节导航过长')
          const limit = rect(sheet.querySelector('.takeaway,.source')).top
          for (const block of body.children) {
            if (!block.getClientRects().length) continue
            if (
              rect(block).top < rect(header).bottom - 1 ||
              rect(block).bottom > limit + 1 ||
              block.scrollWidth > block.clientWidth + 2
            )
              errors.push('内容与标题或页脚重叠，或列宽不足')
          }
          for (const [img, style] of placed) img.style.cssText = style
          return [...new Set(errors)]
        }, i)
        const metrics = await page.evaluate(measurePage)
        if (plan[i] && metrics.seconds > 1.15 * plan[i]) metrics.warnings.push('预计用时超计划 15% 以上')
        audit.push({
          ...metrics,
          slug,
          errors,
          appendix: !!slides[i].appendix,
          n: i + 1,
          plan: plan[i],
          target: (minutes || 0) * 60,
          title: await page.locator('.slides .present h1').first().textContent(),
          url: preview + '#' + (slides[i].id || i + 1),
        })
        for (const err of errors) issues.push(slides[i].where + ' · 第 ' + (i + 1) + ' 页 ' + err)
      }
      console.log(slug + ' · 已检查 ' + slides.length + ' 页')
    }
    await page.close()
    if (issues.length) {
      console.error(slug, issues.join('\n'))
      process.exitCode = 1
    }
  }
  if (mode === 'check') writeQuality(audit)
} finally {
  await browser.close()
}
