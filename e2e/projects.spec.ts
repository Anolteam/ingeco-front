import { expect, test } from '@playwright/test';

const uniqueText = (prefix: string) =>
  `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

test.describe('front <-> back integration (employment offers)', () => {
  test('the offers API is reachable through the Vite proxy', async ({ request }) => {
    const response = await request.get('/api/v1/offers');

    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(3);
  });

  test('displays the employment offers served by the backend with pagination', async ({
    page,
    request,
  }) => {
    const apiBody = await (await request.get('/api/v1/offers')).json();
    const totalOffers = apiBody.data.length;

    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'INGECO CONNECT' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: "Offres d'emploi et d'insertion" }),
    ).toBeVisible();
    await expect(page.getByText(new RegExp(`^${totalOffers} offres disponibles`))).toBeVisible();
    await expect(page.locator('[data-slot="job-listing-card"]')).toHaveCount(
      Math.min(10, totalOffers),
    );
    await expect(page.getByText('Erreur API')).toHaveCount(0);

    if (totalOffers > 10) {
      await expect(page.locator('[data-slot="job-listing-pagination"]')).toBeVisible();
      await page.getByRole('button', { name: 'Page suivante' }).click();
      await expect(
        page.getByText(`${totalOffers} offres disponibles — Page 2 sur ${Math.ceil(totalOffers / 10)}`),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Page 1' }).click();
      await expect(
        page.getByText(`${totalOffers} offres disponibles — Page 1 sur ${Math.ceil(totalOffers / 10)}`),
      ).toBeVisible();
    }
  });

  test('partner can register, login, create, edit, and delete an offer', async ({
    page,
    request,
  }) => {
    const email = `partenaire.${Date.now()}@ingeco.fr`;
    const initialTitle = uniqueText('Médiateur numérique');
    const updatedTitle = uniqueText('Médiateur confirmé');

    await page.goto('/');
    await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
    await page.getByRole('button', { name: 'Créer un compte' }).click();

    await page.getByLabel('Prénom', { exact: true }).fill('Amina');
    await page.getByLabel('Nom', { exact: true }).fill('Diallo');
    await page.getByLabel("Email d'inscription").fill(email);
    await page.getByLabel("Mot de passe d'inscription").fill('StrongPass123!');
    await page.getByLabel('Type de profil').selectOption('partenaire');
    await expect(page.getByLabel('Type de profil').locator('option[value="admin"]')).toHaveCount(0);
    const consent = page.getByRole('checkbox', { name: /consentement RGPD/ });
    await expect(consent).not.toBeChecked();
    let registrationRequests = 0;
    page.on('request', (req) => {
      if (req.method() === 'POST' && req.url().endsWith('/auth/register')) registrationRequests++;
    });
    await page.getByRole('button', { name: "S'inscrire" }).click();
    await expect(page.getByRole('alert')).toContainText('Veuillez accepter le traitement');
    expect(registrationRequests).toBe(0);

    await consent.check();
    const [registration] = await Promise.all([
      page.waitForRequest((req) => req.method() === 'POST' && req.url().endsWith('/auth/register')),
      page.getByRole('button', { name: "S'inscrire" }).click(),
    ]);
    expect(registration.postDataJSON()).toEqual({
      prenom: 'Amina', nom: 'Diallo', email, mot_de_passe: 'StrongPass123!',
      type_profil: 'partenaire', consentement_rgpd: true,
    });

    await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
    await page.getByLabel('Email de connexion').fill(email);
    await page.getByLabel('Mot de passe de connexion').fill('StrongPass123!');
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page.getByText('Amina Diallo (partenaire)')).toBeVisible();
    await page.getByRole('button', { name: 'Publier une offre' }).click();

    await page.getByLabel('Intitulé du poste').fill(initialTitle);
    await page.getByLabel('Entreprise / Structure').fill('Atelier 93');
    await page.getByLabel('Localisation').fill('Bobigny (93)');
    await page.getByLabel('Type de contrat', { exact: true }).selectOption('CDI');
    await page.getByLabel('Description').fill('Accompagnement aux démarches numériques.');
    await page.getByRole('button', { name: "Publier l'offre" }).click();

    await expect(page.getByRole('heading', { name: initialTitle })).toBeVisible();

    const listBody = await (await request.get('/api/v1/offers')).json();
    expect(
      listBody.data.map((offer: { intitule_poste: string }) => offer.intitule_poste),
    ).toContain(initialTitle);

    await page.getByRole('button', { name: `Modifier ${initialTitle}` }).click();
    await page.getByLabel('Intitulé du poste').fill(updatedTitle);
    await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();

    await expect(page.getByRole('heading', { name: updatedTitle })).toBeVisible();

    await page.getByRole('button', { name: `Supprimer ${updatedTitle}` }).click();
    await expect(page.getByRole('heading', { name: updatedTitle })).toHaveCount(0);
  });

  test('shows an error banner when the offers API is unavailable', async ({ page }) => {
    await page.route('**/api/v1/offers', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: 'Service indisponible' }),
      }),
    );

    await page.goto('/');

    await expect(page.getByText('Erreur API')).toBeVisible();
    await expect(page.getByText('Service indisponible')).toBeVisible();
  });
});
