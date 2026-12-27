export async function checkCompanies({ admin, client, app, link, login, click }) {
  await click(admin, 'Выйти')
  await admin.getByLabel('Телефон', { exact: true }).waitFor()
  await login(admin)
  await admin.getByLabel('Название').fill('Студия танца')
  await click(admin, 'Создать компанию')
  await click(admin, '+ Зал')
  await admin.getByLabel('Название зала').fill('Лофт')
  await click(admin, 'Сохранить зал')
  await admin.getByText('Настроить').waitFor()

  const second = await admin.locator('a[target]').getAttribute('href')

  for (const path of [link, second]) {
    await client.goto(app + path)
    await click(client, 'Вперёд')
    await client.getByRole('button', { name: /Лофт 14:00/ }).click()
    await click(client, 'Забронировать')
    await client.getByText('Бронь создана').waitFor()
  }

  await client.goto(app + '/mine')

  const firstBooking = client
    .locator('article')
    .filter({ hasText: 'Ипанема · Лофт' })
    .filter({ hasText: '14:00' })

  const secondBooking = client.locator('article').filter({ hasText: 'Студия танца · Лофт' })

  await firstBooking.getByText('Забронировано').waitFor()
  await secondBooking.getByText('Забронировано').waitFor()
  await click(firstBooking, 'Отменить бронь')
  await firstBooking.getByText('Отменено').waitFor()
  await client.reload()
  await secondBooking.getByText('Забронировано').waitFor()
}
