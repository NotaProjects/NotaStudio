import { expect, test } from '@playwright/test'

test('从工作台访问首页和 Playground 时原稿留在原标签页', async ({ page }) => {
  await page.context().route('https://notaprojects.github.io/**', route => route.fulfill({ body: 'NotaKit' }))
  await page.goto('/')
  await page.getByRole('button', { name: '五线谱', exact: true }).click()
  await page.keyboard.press('c')
  for (const home of [true, false]) {
    const popup = page.waitForEvent('popup')
    await page.getByRole('button', { name: '帮助' }).click()
    await page.getByRole('menuitem', { name: home ? 'NotaKit 首页' : 'Playground' }).click()
    const next = await popup
    await expect(next).toHaveURL(home ? 'https://notaprojects.github.io/NotaWebsite/' : 'https://notaprojects.github.io/NotaWebsite/playground/')
    await next.close()
    await expect(page.locator('rect[data-layer=staff]')).toHaveCount(1)
    await expect(page.getByRole('img', { name: '未保存' })).toBeVisible()
  }
})

test('从分享链接直接打开完整乐谱并返回欢迎页', async ({ page }) => {
  for (const [id, title] of [['cypresses-5', '柏树 · 第五首'], ['mozart-k265', '小星星变奏曲']]) {
    await page.goto('/#' + id)
    await expect(page).toHaveTitle(title + ' · Nota Studio')
    if (id === 'cypresses-5') await expect(page.getByRole('contentinfo')).toContainText('33 小节')
    else await expect(page.getByRole('button', { name: '下一页' })).toBeEnabled()
    await page.getByRole('button', { name: '返回欢迎页' }).click()
    await expect(page.getByRole('main', { name: '欢迎页' })).toBeVisible()
    await page.goto('/')
  }
})
