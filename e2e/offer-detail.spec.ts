import { expect, test, type Page } from '@playwright/test';

const OFFER_TITLE = 'Préparateur de commandes logistique';

/** Other specs add offers, so search for the seeded one instead of relying on its page. */
async function openSeededOffer(page: Page) {
  await page.goto('/');
  await page.getByLabel('Rechercher une offre').fill(OFFER_TITLE);
  await page.getByRole('button', { name: OFFER_TITLE, exact: true }).click();
}

test.describe('Espace 2 — vue détaillée d’une offre', () => {
  test('opens the offer from the list, shows its details and comes back to it', async ({
    page,
  }) => {
    await openSeededOffer(page);

    const title = page.getByRole('heading', { level: 2, name: OFFER_TITLE });
    await expect(title).toBeVisible();
    await expect(title).toBeFocused();

    await expect(page.getByRole('article', { name: OFFER_TITLE, exact: true })).toContainText('LogiPlateforme 93');

    const summary = page.getByRole('complementary', { name: 'En bref' });
    await expect(summary).toContainText('Saint-Denis (93)');
    await expect(summary).toContainText('1 850 € brut / mois');
    await expect(summary).toContainText('Sans diplôme');
    await expect(summary).toContainText('31 décembre 2026');
    await expect(
      page.getByRole('link', { name: 'Écrire à recrutement@logi93.fr' }),
    ).toHaveAttribute('href', 'mailto:recrutement@logi93.fr');

    await page.getByRole('button', { name: 'Retour aux offres' }).click();

    await expect(page.getByLabel('Rechercher une offre')).toHaveValue(OFFER_TITLE);
    await expect(page.getByRole('button', { name: OFFER_TITLE, exact: true })).toBeFocused();
  });

  test('can be opened and read with the keyboard only', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Rechercher une offre').fill(OFFER_TITLE);
    await page.getByRole('button', { name: OFFER_TITLE, exact: true }).focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('heading', { level: 2, name: OFFER_TITLE })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Retour aux offres' })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('button', { name: OFFER_TITLE, exact: true })).toBeFocused();
  });

  for (const viewport of [
    { name: 'téléphone', width: 375, height: 812 },
    { name: 'tablette', width: 768, height: 1024 },
  ]) {
    test(`fits a ${viewport.name} screen without horizontal scrolling`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await openSeededOffer(page);
      await expect(page.getByRole('heading', { level: 2, name: OFFER_TITLE })).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
