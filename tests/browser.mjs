import { checkEditor } from './support/editor.mjs'
import { checkLargeCalendar } from './support/large-calendar.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { randomInt } from 'node:crypto'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const app = 'http://127.0.0.1:3100'
const admin = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const client = await browser.newPage({ viewport: { width: 360, height: 800 } })
const errors = []

for (const page of [admin, client]) {
  page.setDefaultTimeout(4500)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('dialog', (dialog) => dialog.accept())
}

const click = (page, name) => page.getByRole('button', { name, exact: true }).click()

async function login(page) {
  await page.getByLabel('Телефон', { exact: true }).fill('79' + randomInt(100000000, 999999999))
  await page.getByLabel(/Тестовый код/).fill('0000')
  await click(page, 'Войти')
}

async function createStudio() {
  await admin.goto(app)
  await login(admin)
  await admin.getByLabel('Название').fill('Ипанема')
  await click(admin, 'Создать компанию')
  await click(admin, '+ Зал')
  await admin.getByLabel('Название зала').fill('Лофт')
  await checkEditor(admin)
  await admin.getByText('Разделить интервал').first().click()
  await admin.getByRole('combobox', { name: 'До', exact: true }).first().selectOption('34')
  await admin.getByLabel('₽/час').first().fill('800')
  await admin.getByText('Разделить интервал').last().click()
  await admin.getByText('Удалить ставку').last().click()
  await admin.getByLabel('От скольких часов').fill('2.5')
  await admin.getByLabel('Скидка на всю бронь').fill('10')
  await click(admin, 'Применить ко всем рабочим дням')
  await click(admin, 'Сохранить зал')
  await admin.getByText('Настроить').waitFor()
  await admin.reload()
  await click(admin, 'Настроить')
  assert.deepEqual(
    await admin.getByLabel('₽/час').evaluateAll((fields) => fields.map((f) => f.value)),
    ['800', '1000', '1500'],
  )
  await click(admin, 'Ср')
  assert.equal(await admin.getByLabel('От скольких часов').inputValue(), '2.5')
  assert.equal(await admin.getByLabel('Скидка на всю бронь').inputValue(), '10')

  await click(admin, 'Закрыть')
  const link = await admin.locator('a[target]').getAttribute('href')

  return link
}

async function book(link) {
  await client.goto(app + link)
  await click(client, 'Вперёд')
  await client.getByRole('button', { name: /Лофт 16:30/ }).click()
  await client.getByLabel('Окончание').selectOption('37')
  await client.getByText(/Итого 2\s150/).waitFor()

  await client.getByLabel('Окончание').selectOption('38')
  await client.getByText(/Итого 2\s610/).waitFor()
  await login(client)
  await click(client, 'Забронировать')
  await client.getByText('Бронь создана').waitFor()
}

async function moveAndCancel() {
  await click(admin, 'Вперёд')
  await admin.locator('button').filter({ hasText: '16:30–19:00' }).click()
  await click(admin, 'Перенести')
  await admin.getByRole('button', { name: /Лофт 21:30/ }).click()
  await admin.getByText(/Прежняя длительность/).waitFor()
  await click(admin, 'Закрыть')
  await admin.getByRole('button', { name: /Лофт 10:00/ }).click()
  await click(admin, 'Подтвердить перенос')
  await admin.getByText('Бронь перенесена').waitFor()
  await client.goto(app + '/mine')
  await client.reload()
  await client.getByText(/До переноса/).waitFor()
  await click(client, 'Отменить бронь')
  await client.getByText('Отменено').waitFor()
  await admin.reload()
  await admin.getByText('Настроить').waitFor()
}

try {
  const link = await createStudio()

  await book(link)
  await moveAndCancel()
  await checkLargeCalendar({ admin, client, app, link, click })

  assert.deepEqual(errors, [])
  console.log('OK: 2 sessions, price, booking, move, history, cancel, 30 rooms')
} catch (error) {
  console.error(
    (await client.innerText('body')).slice(0, 320),
    (await admin.innerText('body')).slice(0, 320),
    errors,
  )
  throw error
} finally {
  await browser.close()
}
