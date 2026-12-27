import assert from 'node:assert/strict'

export async function checkLargeCalendar({ admin, client, app, link, click }) {
  const company = link.split('/').at(-1)
  const response = await admin.request.get(app + '/api/calendar/' + company + '?date=2099-01-05')
  assert.ok(response.ok())

  const { rooms } = await response.json()

  for (let i = 2; i <= 30; i++) {
    const result = await admin.request.post(app + '/api/rooms', {
      data: { name: 'Студия ' + i, days: rooms[0].days },
    })

    assert.ok(result.ok())
  }

  await admin.reload()
  await click(admin, 'Вперёд')
  await admin.getByText('Залы · 30').waitFor()
  await admin.getByRole('button', { name: /Лофт 10:00/ }).waitFor()
  await client.goto(app + link)
  await click(client, 'Вперёд')
  await client.getByText('Залы · 30').waitFor()

  for (const page of [client, admin]) {
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )

    if (process.env.SHOTS) {
      await page.screenshot({ path: '.codex/' + page.viewportSize().width + '.png' })
    }
  }

  for (const width of [390, 768, 1440, 1920]) {
    await client.setViewportSize({ width, height: 900 })
    assert.equal(
      await client.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
  }
}
