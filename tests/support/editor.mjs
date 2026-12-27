import assert from 'node:assert/strict'

export async function checkEditor(page) {
  const name = page.getByLabel('Название зала')
  const price = page.getByLabel('₽/час').first()

  await price.fill('1000,13')
  await price.press('ArrowUp')
  assert.equal(await price.inputValue(), '1001,13')
  await price.press('ArrowDown')
  assert.equal(await price.inputValue(), '1000,13')
  await price.fill('1000.13')
  await price.blur()
  assert.equal(await price.inputValue(), '1000,13')

  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 850 })

    const monday = await page.getByRole('button', { name: 'Пн', exact: true }).boundingBox()
    const sunday = await page.getByRole('button', { name: 'Вс', exact: true }).boundingBox()

    assert.equal(monday.y, sunday.y)

    const gaps = await name.evaluate((input) => {
      const dialog = input.closest('dialog')
      const box = dialog.getBoundingClientRect()
      const field = input.getBoundingClientRect()
      const arrow = dialog.querySelector('select').parentElement

      return {
        left: field.left - box.left,
        right: box.left + dialog.clientWidth + dialog.clientLeft * 2 - field.right,
        inset: getComputedStyle(arrow, '::after').right,
        overflow: dialog.scrollWidth - dialog.clientWidth,
      }
    })

    assert.ok(Math.abs(gaps.left - gaps.right) < 1, JSON.stringify(gaps))
    assert.equal(gaps.inset, '16px')
    assert.equal(gaps.overflow, 0)

    if (process.env.SHOTS) {
      await page.getByRole('dialog').evaluate((dialog) => {
        dialog.scrollTop = 0
      })
      await page.screenshot({ path: '.codex/editor-' + width + '.png' })
    }
  }

  await price.fill('1000')
}
