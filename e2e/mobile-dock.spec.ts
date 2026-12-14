import { expect, test } from '@playwright/test';

test.describe('Unified Map Home, Mobile Clean Map, BottomDock & Desktop Nav', () => {
  test('mobile (390x844): shows clean full-screen map without TopBar or zoom buttons and groups filters in animated bottom sheet', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const mapCanvas = page.getByTestId('mobilite-map-canvas');
    await expect(mapCanvas).toBeVisible();
    const mapBox = await mapCanvas.boundingBox();
    expect(mapBox).not.toBeNull();
    expect(mapBox!.width).toBeGreaterThanOrEqual(389);
    expect(mapBox!.height).toBeGreaterThanOrEqual(843);

    await expect(page.getByLabel('Où allez-vous ?')).toBeVisible();
    await expect(page.getByRole('button', { name: /Ingeco Territoires/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Connexion/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Thème/i })).toHaveCount(0);
    await expect(page.locator('.leaflet-control-zoom')).toHaveCount(0);

    const toggleSheet = page.getByRole('button', { name: 'Afficher' });
    await expect(toggleSheet).toHaveAttribute('aria-expanded', 'false');
    await toggleSheet.click();
    await expect(page.getByRole('button', { name: 'Réduire' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.getByRole('group', { name: 'Rubriques mobilité' })).toBeVisible();

    const dock = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(dock).toBeVisible();

    const accueilBtn = dock.getByRole('button', { name: 'Accueil' });
    await expect(accueilBtn).toHaveAttribute('aria-current', 'page');

    const expectedLabels = ['Accueil', 'Espaces', 'Agenda', 'Mon espace'];
    for (const label of expectedLabels) {
      const btn = dock.getByRole('button', { name: label });
      await expect(btn).toBeVisible();
      const box = await btn.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    await dock.getByRole('button', { name: 'Espaces' }).click();
    await expect(page.getByRole('heading', { name: 'Espaces' })).toBeVisible();

    const themeButton = page.getByRole('button', { name: /Thème/i });
    await themeButton.click();
    const resolvedAfterFirstClick = await page.evaluate(
      () => document.documentElement.dataset.theme,
    );
    expect(['light', 'dark']).toContain(resolvedAfterFirstClick);

    await expect(page.getByRole('button', { name: /Depann'Age/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Entrepreneuriat/i })).toHaveCount(0);

    await page.getByRole('button', { name: /Hub jeunesse/i }).click();
    await expect(page.getByRole('heading', { name: 'Hub Jeunesse (16-25 ans)' })).toBeVisible();

    await page.getByLabel('Commune ou quartier').fill('Saint-Denis');
    await page.getByRole('button', { name: /Confirmer mon intérêt/i }).click();

    await expect(page.getByText(/votre demande pour .* a été transmise au Hub Jeunesse/i)).toBeVisible();
  });

  test('desktop (1280x800): displays the same map-first Home features with floating top navigation pill', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole('button', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page');

    await expect(page.getByTestId('mobilite-map-canvas')).toBeVisible();
    await expect(page.getByLabel('Où allez-vous ?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Afficher' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});
