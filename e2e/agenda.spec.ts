import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'StrongPass123!';

const uniqueText = (prefix: string) =>
  `${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

/** Local "YYYY-MM-DD" for a day offset from today. */
const dayFromToday = (offset: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

async function registerAndLogin(page: Page, email: string, typeProfil: string) {
  await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  await page.getByLabel('Prénom', { exact: true }).fill('Karim');
  await page.getByLabel('Nom', { exact: true }).fill('Benali');
  await page.getByLabel("Email d'inscription").fill(email);
  await page.getByLabel("Mot de passe d'inscription").fill(PASSWORD);
  await page.getByLabel('Type de profil').selectOption(typeProfil);
  await page.getByLabel(/politique de confidentialité/i).check();
  await page.getByRole('button', { name: "S'inscrire" }).click();
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
  await page.getByLabel('Email de connexion').fill(email);
  await page.getByLabel('Mot de passe de connexion').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}

/** The list only shows the visible month: move forward if the event is next month. */
async function showEventCard(page: Page, title: string) {
  const card = page.getByRole('article', { name: title });
  if ((await card.count()) === 0) {
    await page.getByRole('button', { name: 'Mois suivant' }).click();
  }
  await expect(card).toBeVisible();
  return card;
}

test.describe('Espace 8 — Agenda et actualités', () => {
  test('the agenda and news APIs are reachable through the Vite proxy', async ({ request }) => {
    const events = await (await request.get('/api/v1/evenements?a_venir=true')).json();
    expect(events.success).toBe(true);
    expect(events.data.length).toBeGreaterThanOrEqual(5);
    expect(events.data[0]).toHaveProperty('places_restantes');

    const news = await (await request.get('/api/v1/actualites')).json();
    expect(news.success).toBe(true);
    expect(news.data.length).toBeGreaterThanOrEqual(3);
  });

  test('a partner publishes an event and a resident registers in one click', async ({ page }) => {
    const title = uniqueText('Atelier entretien');

    await page.goto('/');
    await registerAndLogin(page, `partenaire.agenda.${Date.now()}@ingeco.fr`, 'partenaire');
    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('button', { name: 'Agenda' })
      .click();
    await expect(page.getByRole('heading', { name: 'Agenda et actualités' })).toBeVisible();

    await page.getByRole('button', { name: 'Publier un événement' }).click();
    await page.getByLabel("Titre de l'événement").fill(title);
    await page.getByLabel('Thème', { exact: true }).selectOption('emploi');
    await page.getByLabel('Format', { exact: true }).selectOption('atelier');
    await page.getByLabel('Date', { exact: true }).fill(dayFromToday(3));
    await page.getByLabel('Début', { exact: true }).fill('10:00');
    await page.getByLabel('Fin', { exact: true }).fill('12:00');
    await page.getByLabel('Lieu (adresse)').fill('Maison de Quartier, Bondy');
    await page.getByLabel('Places', { exact: true }).fill('1');
    await page.getByRole('button', { name: "Publier l'événement" }).click();
    await expect(page.getByText("L'événement est publié.")).toBeVisible();
    await showEventCard(page, title);

    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await registerAndLogin(page, `usager.agenda.${Date.now()}@ingeco.fr`, 'usager');
    await expect(page.getByRole('heading', { name: 'Agenda et actualités' })).toBeVisible();

    const card = await showEventCard(page, title);
    await expect(card.getByText('1 place disponible')).toBeVisible();
    await card.getByRole('button', { name: `Je m'inscris à ${title}` }).click();
    await expect(page.getByText('Votre inscription est confirmée.')).toBeVisible();
    await expect(card.getByText('Vous êtes inscrit(e).')).toBeVisible();
    await expect(card.getByText('Complet', { exact: true })).toBeVisible();

    await card.getByRole('button', { name: `Annuler mon inscription à ${title}` }).click();
    await expect(page.getByText('Votre inscription est annulée.')).toBeVisible();
    await expect(card.getByRole('button', { name: `Je m'inscris à ${title}` })).toBeVisible();
  });

  test('visitors browse the calendar by week and read the news', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('button', { name: 'Agenda' })
      .click();

    await page.getByRole('button', { name: 'Vue semaine' }).click();
    await expect(page.getByRole('heading', { name: /^Semaine du/ })).toBeVisible();
    await page.getByRole('button', { name: 'Vue mois' }).click();
    await page.getByRole('button', { name: 'Culture' }).click();
    await expect(page.getByRole('button', { name: 'Culture' })).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: 'Actualités', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Actualités du territoire' })).toBeVisible();
    await page.getByRole('button', { name: 'On recrute' }).click();
    await expect(page.locator('[data-slot="agenda-news-card"]').first()).toContainText(
      'On recrute',
    );
  });
});
