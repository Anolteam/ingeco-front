import { expect, test, type Page } from '@playwright/test'

const uniqueTitle = (prefix: string) =>
  `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

const projectCard = (page: Page, title: string) =>
  page.locator('div.bg-white').filter({ has: page.getByRole('heading', { name: title }) })

test.describe('front <-> back integration', () => {
  test('the API is reachable through the Vite proxy', async ({ request }) => {
    const response = await request.get('/api/v1/projects')

    expect(response.ok()).toBeTruthy()
    const body = await response.json()
    expect(body.success).toBe(true)
    expect(Array.isArray(body.data)).toBe(true)
  })

  test('displays the projects served by the backend', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { name: 'Ingeco Workspace' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Projet Ingeco Démo' })).toBeVisible()
    await expect(page.getByText('Erreur API')).toHaveCount(0)
  })

  test('creates a project from the UI and persists it in the backend', async ({
    page,
    request,
  }) => {
    const title = uniqueTitle('Projet e2e')
    await page.goto('/')

    await page.getByPlaceholder('Ex: Refonte Dashboard').fill(title)
    await page.getByPlaceholder('Détails du projet...').fill('Créé par le test e2e')
    await page.getByRole('button', { name: 'Créer le projet' }).click()

    await expect(page.getByRole('heading', { name: title })).toBeVisible()

    const body = await (await request.get('/api/v1/projects')).json()
    expect(body.data.map((project: { title: string }) => project.title)).toContain(title)
  })

  test('deletes a project from the UI and removes it from the backend', async ({
    page,
    request,
  }) => {
    const title = uniqueTitle('Projet à supprimer')
    const created = await request.post('/api/v1/projects', { data: { title } })
    expect(created.status()).toBe(201)
    const { id } = (await created.json()).data

    await page.goto('/')
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await projectCard(page, title).getByRole('button', { name: 'Supprimer' }).click()

    await expect(page.getByRole('heading', { name: title })).toHaveCount(0)
    const lookup = await request.get(`/api/v1/projects/${id}`)
    expect(lookup.status()).toBe(404)
  })

  test('shows an error banner when the API is unavailable', async ({ page }) => {
    await page.route('**/api/v1/projects', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: 'Service indisponible' }),
      }),
    )

    await page.goto('/')

    await expect(page.getByText('Erreur API')).toBeVisible()
    await expect(page.getByText('Service indisponible')).toBeVisible()
  })
})
