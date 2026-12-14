import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'StrongPass123!';

async function registerAndLogin(
  page: Page,
  email: string,
  typeProfil: 'usager' | 'chauffeur' | 'partenaire',
  prenom = 'Karim',
  nom = 'Benali',
) {
  await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  await page.getByLabel('Prénom', { exact: true }).fill(prenom);
  await page.getByLabel('Nom', { exact: true }).fill(nom);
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

async function loginExisting(page: Page, email: string) {
  await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
  await page.getByLabel('Email de connexion').fill(email);
  await page.getByLabel('Mot de passe de connexion').fill(PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}

function futureIsoDate(offsetDays: number): string {
  const target = new Date();
  target.setDate(target.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}`;
}

function formatIsoFr(isoDate: string, time: string): string {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y} à ${time.replace(':', 'h')}`;
}

test.describe('Espace 9 — Mobilité inclusive & transport solidaire', () => {
  test('the mobility catalog, devices, and routing APIs are reachable through the Vite proxy', async ({
    request,
  }) => {
    const points = await (await request.get('/api/v1/mobilite/points')).json();
    expect(points.success).toBe(true);
    expect(points.data.length).toBeGreaterThanOrEqual(6);

    const devices = await (await request.get('/api/v1/mobilite/dispositifs')).json();
    expect(devices.success).toBe(true);
    expect(devices.data.length).toBeGreaterThanOrEqual(5);

    const adresses = await (await request.get('/api/v1/mobilite/adresses?q=Bobigny')).json();
    expect(adresses.success).toBe(true);
    expect(adresses.data.length).toBeGreaterThanOrEqual(1);

    const routeRes = await request.post('/api/v1/mobilite/itineraire', {
      data: {
        adresse_depart: '12 Rue de la République, Saint-Denis',
        adresse_arrivee: '3 Esplanade Jean Moulin, Bobigny',
      },
    });
    expect(routeRes.ok()).toBe(true);
    const route = await routeRes.json();
    expect(route.success).toBe(true);
    expect(route.data.distance_km).toBeGreaterThan(0);
    expect(route.data.duree_minutes).toBeGreaterThanOrEqual(1);
    expect(route.data.geometrie.length).toBeGreaterThanOrEqual(2);
    expect(Number(route.data.tarif_solidaire_estime)).toBeGreaterThan(0);
  });

  test('visitors browse the mobility map, solidarity devices, and run a diagnostic with 1-click handoff', async ({
    page,
  }) => {
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('button', { name: 'Espaces' })
      .click();
    await page.getByRole('button', { name: /Mobilité inclusive/i }).click();
    await expect(
      page.getByRole('heading', { name: 'Mobilité inclusive & transport solidaire' }),
    ).toBeVisible();
    await expect(page.getByTestId('mobilite-map-canvas')).toBeVisible();
    await expect(page.locator('img.leaflet-tile').first()).toHaveAttribute('src', /\?key=/);

    await page.getByRole('button', { name: 'Garage solidaire', exact: true }).click();
    await expect(page.getByText(/Garage Solidaire/i).first()).toBeVisible();

    await page.getByRole('button', { name: /Aides & Dispositifs/i }).click();
    await expect(page.getByText(/Navigo Solidarité/i).first()).toBeVisible();

    await page.getByRole('button', { name: /Diagnostic Mobilité/i }).click();
    await page.getByLabel(/Adresse de départ/i).fill('12 Rue de la République, Saint-Denis');
    await page.getByLabel(/Lieu de la formation/i).fill('Zone Paris Nord 2, Villepinte');
    await page.getByLabel(/Intitulé de la formation/i).fill('CAP Logistique');
    await page.getByLabel(/Horaires décalés/i).check();
    await page.getByRole('button', { name: /Lancer mon diagnostic mobilité/i }).click();

    await expect(page.getByText(/Niveau de frein :/i)).toBeVisible();
    await expect(page.getByLabel("Résumé de l'itinéraire calculé")).toBeVisible();

    await page.getByRole('button', { name: /Réserver un trajet solidaire pour cette formation/i }).click();
    await expect(page.getByText(/Connectez-vous pour réserver un trajet solidaire/i)).toBeVisible();
  });

  test('usager books a ride with map route & welcome voucher, chauffeur completes course, usager tracks on map and rates', async ({
    page,
  }) => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const usagerEmail = `usager.mob.${suffix}@ingeco.fr`;
    const chauffeurEmail = `chauffeur.mob.${suffix}@ingeco.fr`;

    await page.goto('/');
    await registerAndLogin(page, usagerEmail, 'usager', 'Amina', 'Touré');

    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('button', { name: 'Espaces' })
      .click();
    await page.getByRole('button', { name: /Mobilité inclusive/i }).click();
    await page.getByRole('button', { name: /Transport Solidaire/i }).click();
    await expect(page.getByRole('heading', { name: 'Réserver un trajet solidaire' })).toBeVisible();
    await expect(page.getByText(/bon\(s\) transport actif\(s\)/i)).toBeVisible();

    const departInput = page.getByLabel(/Adresse de départ/i);
    await departInput.click();
    await departInput.fill('République');
    await expect(page.getByRole('listbox', { name: /Propositions \(ride-depart\)/i })).toBeVisible();
    await page.getByRole('option', { name: /12 Rue de la République, 93200 Saint-Denis/i }).click();

    const arriveeInput = page.getByLabel(/Adresse d'arrivée/i);
    await arriveeInput.click();
    await arriveeInput.fill('Jean Moulin');
    await expect(page.getByRole('listbox', { name: /Propositions \(ride-arrivee\)/i })).toBeVisible();
    await page
      .getByRole('option', { name: /3 Esplanade Jean Moulin \(Préfecture\), 93000 Bobigny/i })
      .click();

    await expect(page.getByLabel("Résumé de l'itinéraire calculé")).toBeVisible();
    const bookedDate = futureIsoDate(3);
    await page.getByLabel(/Date de la course/i).fill(bookedDate);
    await page.getByLabel(/Heure de départ/i).fill('10:45');
    await page.getByLabel(/Motif/i).fill('Entretien CAP Logistique');

    await page.getByRole('button', { name: /Confirmer ma demande de trajet/i }).click();
    await expect(page.getByText('Votre réservation de trajet solidaire est enregistrée.')).toBeVisible();
    await expect(page.getByText('En attente', { exact: true })).toBeVisible();

    // Book a second distinct ride so the chauffeur can switch between two different routes
    await page.getByLabel(/Adresse de départ/i).fill('24 Rue de Paris, Montreuil');
    await page.getByLabel(/Adresse d'arrivée/i).fill('18 Avenue de la Gare, Aulnay-sous-Bois');
    await page.getByLabel(/Date de la course/i).fill(bookedDate);
    await page.getByLabel(/Heure de départ/i).fill('16:00');
    await page.getByLabel(/Motif/i).fill('Atelier insertion Aulnay');
    await page.getByRole('button', { name: /Confirmer ma demande de trajet/i }).click();
    await expect(page.getByText('En attente', { exact: true }).first()).toBeVisible();

    // Chauffeur logs in, opens profile via header name menu, enters dedicated workspace, switches between courses on map, and completes it
    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await registerAndLogin(page, chauffeurEmail, 'chauffeur', 'Moussa', 'Diallo');

    // Usager Transport Solidaire view must NOT contain chauffeur UI even when logged in as chauffeur
    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('button', { name: 'Espaces' })
      .click();
    await page.getByRole('button', { name: /Mobilité inclusive/i }).click();
    await page.getByRole('button', { name: 'Transport Solidaire', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Réserver un trajet solidaire' })).toBeVisible();
    await expect(page.getByText('Mon Espace Chauffeur')).toHaveCount(0);

    await page.getByRole('button', { name: /Moussa Diallo \(chauffeur\)/i }).click();
    await page.getByRole('menuitem', { name: 'Afficher le profil' }).click();
    await page.getByRole('button', { name: 'Accéder à mon espace' }).click();

    await expect(page.getByRole('heading', { name: 'Mon Espace Chauffeur' })).toBeVisible();
    await page
      .getByRole('button', {
        name: /24 Rue de Paris, Montreuil → 18 Avenue de la Gare, Aulnay-sous-Bois/i,
      })
      .click();
    const routeSummary = page.getByLabel("Résumé de l'itinéraire calculé");
    await expect(routeSummary).toBeVisible();
    const montreuilKey = await routeSummary.getAttribute('data-route-key');
    const montreuilPath = await page.locator('path.leaflet-interactive').last().getAttribute('d');
    await expect(routeSummary).toContainText('Montreuil');

    // Switch back to first course -> map polyline & route summary key must change immediately
    await page
      .getByRole('button', {
        name: /12 Rue de la République.*Saint-Denis → 3 Esplanade Jean Moulin.*Bobigny/i,
      })
      .click();
    await expect(routeSummary).toContainText('Saint-Denis');
    const stDenisKey = await routeSummary.getAttribute('data-route-key');
    const stDenisPath = await page.locator('path.leaflet-interactive').last().getAttribute('d');
    expect(stDenisKey).not.toBe(montreuilKey);
    expect(stDenisPath).not.toBe(montreuilPath);
    await expect(page.getByText('Temps estimé', { exact: true })).toBeVisible();

    // Driver does NOT need to fill any license/vehicle info to accept courses
    await expect(page.getByLabel(/N° de permis/i)).toHaveCount(0);
    await expect(page.getByLabel('Immatriculation')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /En ligne/i })).toBeVisible();

    await page.getByRole('button', { name: 'Accepter' }).first().click();
    await expect(page.getByText('Confirmée', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Démarrer la course' }).first().click();
    await expect(page.getByText('En cours', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Terminer la course' }).first().click();
    await expect(page.getByText('Terminée', { exact: true })).toBeVisible();

    // Usager logs back in, displays the chauffeur route on the map, checks notifications, and rates 5/5
    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await loginExisting(page, usagerEmail);

    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('button', { name: 'Espaces' })
      .click();
    await page.getByRole('button', { name: /Mobilité inclusive/i }).click();
    await page.getByRole('button', { name: 'Transport Solidaire', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Réserver un trajet solidaire' })).toBeVisible();
    const completedCard = page.locator('li', { hasText: 'Terminée' }).first();
    await expect(completedCard).toBeVisible();
    await completedCard.getByRole('button', { name: /Voir le trajet du chauffeur sur la carte/i }).click();
    await expect(page.getByLabel("Résumé de l'itinéraire calculé")).toBeVisible();
    await expect(page.getByText(/Moussa Diallo/i).first()).toBeVisible();

    await completedCard.getByRole('button', { name: 'Noter 5 sur 5' }).click();
    await expect(completedCard.getByText(/Note attribuée : 5\/5/i)).toBeVisible();
    await page.getByRole('button', { name: 'Déconnexion' }).click();
  });

  test('usager@gmail.com ("Usager Usager") gets admin role and navigates via profile to dedicated Chauffeur/Admin workspace', async ({
    page,
  }) => {
    const chosenDate = futureIsoDate(4);
    const expectedLabel = formatIsoFr(chosenDate, '14:15');

    await page.goto('/');
    await registerAndLogin(page, 'usager@gmail.com', 'usager', 'Usager', 'Usager');
    await expect(page.getByText(/Usager Usager \(admin\)/i)).toBeVisible();

    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('button', { name: 'Espaces' })
      .click();
    await page.getByRole('button', { name: /Mobilité inclusive/i }).click();
    await page.getByRole('button', { name: 'Transport Solidaire', exact: true }).click();

    await expect(page.getByRole('button', { name: /Vue Chauffeur/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Supervision Admin/i })).toHaveCount(0);

    await page.getByLabel(/Adresse de départ/i).fill('Place du Caquet, Saint-Denis');
    await page.getByLabel(/Adresse d'arrivée/i).fill('3 Esplanade Jean Moulin, Bobigny');
    await page.getByLabel(/Date de la course/i).fill(chosenDate);
    await page.getByLabel(/Heure de départ/i).fill('14:15');
    await page.getByRole('button', { name: /Confirmer ma demande de trajet/i }).click();
    await expect(page.getByText(new RegExp(expectedLabel)).first()).toBeVisible();

    // Open profile from header user dropdown, then enter dedicated Chauffeur/Admin workspace
    await page.getByRole('button', { name: /Usager Usager \(admin\)/i }).click();
    await page.getByRole('menuitem', { name: 'Afficher le profil' }).click();
    await expect(page.getByRole('heading', { name: 'Usager Usager' })).toBeVisible();
    await page.getByRole('button', { name: 'Accéder à mon espace' }).click();
    await expect(page.getByRole('heading', { name: 'Mon Espace Chauffeur' })).toBeVisible();

    await page.getByLabel(/Filtrer par date/i).fill(chosenDate);
    await page
      .getByRole('button', {
        name: /Place du Caquet, Saint-Denis → 3 Esplanade Jean Moulin, Bobigny/i,
      })
      .click();
    await expect(page.getByLabel("Résumé de l'itinéraire calculé")).toBeVisible();

    await expect(page.getByLabel(/N° de permis/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /En ligne/i })).toBeVisible();

    await page.getByRole('button', { name: 'Accepter' }).first().click();
    await expect(page.getByText('Confirmée', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Démarrer la course' }).first().click();
    await expect(page.getByText('En cours', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Terminer la course' }).first().click();
    await expect(page.getByText('Terminée', { exact: true })).toBeVisible();

    // Switch to Supervision Admin inside dedicated workspace & verify date filter + map supervision
    await page.getByRole('button', { name: /Supervision Admin/i }).click();
    await expect(page.getByRole('heading', { name: /Supervision Administrateur/i })).toBeVisible();
    await page.getByLabel(/Filtrer par date de course/i).fill(chosenDate);
    await expect(page.getByText(new RegExp(expectedLabel)).first()).toBeVisible();
    await expect(page.getByLabel('Carte de supervision admin')).toBeVisible();
  });
});
