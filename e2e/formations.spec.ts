import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const formationPayload = {
  titre: 'Initiation numérique', description: 'Les outils du quotidien.',
  objectifs: 'Utiliser un navigateur.', prerequis: 'Aucun prérequis', duree: '21 heures',
  prise_en_charge_financiere: 'Gratuit', categorie: 'remise_a_niveau',
};
const unique = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

async function account(request: APIRequestContext, type_profil = 'admin') {
  const email = `formation-${unique()}@example.com`;
  const mot_de_passe = 'FormationTest123!';
  const created = await request.post('/api/v1/auth/register', {
    data: { email, mot_de_passe, prenom: 'Camille', nom: 'Test', type_profil },
  });
  expect(created.status()).toBe(201);
  const login = await request.post('/api/v1/auth/login', { data: { email, mot_de_passe } });
  expect(login.status()).toBe(200);
  const token = (await login.json()).data.access_token as string;
  return { email, mot_de_passe, headers: { Authorization: `Bearer ${token}` } };
}

async function openFormations(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Formations', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Formation — Potentiel Réussite' })).toBeVisible();
}

async function loginFormationAccount(page: Page, credentials: { email: string; mot_de_passe: string }) {
  await openFormations(page);
  await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
  await page.getByLabel('Email de connexion').fill(credentials.email);
  await page.getByLabel('Mot de passe de connexion').fill(credentials.mot_de_passe);
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Formation — Potentiel Réussite' })).toBeVisible();
}

async function createActionFormation(request: APIRequestContext, headers: Record<string, string>) {
  const response = await request.post('/api/v1/formations', {
    headers, data: { ...formationPayload, titre: `Formation actions ${unique()}` },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).data as { id_formation: number; titre: string };
}

test('public catalogue, account-linked preinscription and admin processing work together', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openFormations(page);
  await expect(page.getByRole('button', { name: 'Ajouter une formation' })).toHaveCount(0);

  // Use the existing registration screen, then return to formations after login.
  const email = `formation-ui-${unique()}@example.com`;
  await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  await page.getByLabel('Prénom', { exact: true }).fill('Camille');
  await page.getByLabel('Nom', { exact: true }).fill('Admin');
  await page.getByLabel("Email d'inscription").fill(email);
  await page.getByLabel("Mot de passe d'inscription").fill('FormationTest123!');
  await page.getByLabel('Type de profil').selectOption('admin');
  await page.getByRole('button', { name: "S'inscrire" }).click();
  await expect(page.getByRole('heading', { name: 'Connexion', exact: true })).toBeVisible();
  await page.getByLabel('Email de connexion').fill(email);
  await page.getByLabel('Mot de passe de connexion').fill('FormationTest123!');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Formation — Potentiel Réussite' })).toBeVisible();

  const title = `Atelier numérique ${unique()}`;
  await page.getByRole('button', { name: 'Ajouter une formation' }).click();
  for (const [label, value] of Object.entries({
    Titre: title, Description: formationPayload.description, Objectifs: formationPayload.objectifs,
    Prérequis: formationPayload.prerequis, Durée: formationPayload.duree,
    'Prise en charge financière': formationPayload.prise_en_charge_financiere,
  })) await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByLabel('Catégorie de la formation').selectOption('remise_a_niveau');
  await page.getByRole('button', { name: 'Créer la formation', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Formation créée.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();

  await page.getByRole('button', { name: `Modifier ${title}`, exact: true }).click();
  const updatedTitle = `${title} confirmé`;
  await page.getByLabel('Titre', { exact: true }).fill(updatedTitle);
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Formation modifiée.' })).toBeVisible();
  const all = (await (await request.get('/api/v1/formations')).json()).data;
  const formation = all.find((item: { titre: string }) => item.titre === updatedTitle);
  expect(formation).toBeTruthy();

  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await expect(page.getByRole('button', { name: 'Ajouter une formation' })).toHaveCount(0);
  await page.getByLabel('Rechercher une formation').fill(updatedTitle);
  await page.getByLabel('Catégorie', { exact: true }).selectOption('competences_cles');
  await page.getByRole('button', { name: 'Rechercher', exact: true }).click();
  await expect(page.getByText('Aucune formation trouvée.')).toBeVisible();
  await page.getByLabel('Catégorie', { exact: true }).selectOption('remise_a_niveau');
  await page.getByRole('button', { name: 'Rechercher', exact: true }).click();
  await expect(page.getByRole('heading', { name: updatedTitle, exact: true })).toBeVisible();
  await page.getByRole('button', { name: `Voir ${updatedTitle}`, exact: true }).click();
  const detail = page.getByRole('region', { name: 'Détail de la formation' });
  await expect(detail.getByText(formationPayload.objectifs)).toBeVisible();
  await expect(detail.getByLabel('Email', { exact: true })).toHaveCount(0);
  const member = await account(request, 'usager');
  await detail.getByRole('button', { name: 'Se connecter pour se préinscrire' }).click();
  await page.getByLabel('Email de connexion').fill(member.email);
  await page.getByLabel('Mot de passe de connexion').fill(member.mot_de_passe);
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.getByRole('button', { name: `Voir ${updatedTitle}`, exact: true }).click();
  await expect(detail.getByLabel('Nom', { exact: true })).toHaveValue('Test');
  await expect(detail.getByLabel('Prénom', { exact: true })).toHaveValue('Camille');
  await expect(detail.getByLabel('Email', { exact: true })).toHaveValue(member.email);
  await detail.getByLabel('Nom', { exact: true }).fill('Dupont');
  await detail.getByLabel('Prénom', { exact: true }).fill('Alex');
  const applicantEmail = `candidat-${unique()}@example.com`;
  await detail.getByLabel('Email', { exact: true }).fill(applicantEmail);
  await detail.getByLabel('Téléphone (facultatif)').fill('0600000000');
  await detail.getByLabel('Message (facultatif)').fill('Je suis intéressé.');
  const [submitted] = await Promise.all([
    page.waitForRequest((req) => req.method() === 'POST' && req.url().endsWith(`/formations/${formation.id_formation}/preinscriptions`)),
    detail.getByRole('button', { name: 'Envoyer ma préinscription' }).click(),
  ]);
  expect(submitted.headers()['authorization']).toMatch(/^Bearer /);
  expect(Object.keys(submitted.postDataJSON()).sort()).toEqual(['email', 'message', 'nom', 'prenom', 'telephone']);
  await expect(page.getByRole('status')).toContainText('Votre demande de préinscription a bien été envoyée. Elle ne confirme pas votre admission.');
  await expect(detail.getByText('Demande déjà envoyée')).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Envoyer ma préinscription' })).toHaveCount(0);
  const duplicate = await request.post(`/api/v1/formations/${formation.id_formation}/preinscriptions`, {
    headers: member.headers, data: { nom: 'Dupont', prenom: 'Alex', email: `different-${unique()}@example.com` },
  });
  expect(duplicate.status()).toBe(409);
  await expect(page.getByText(/Note interne/)).toHaveCount(0);

  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
  await page.getByLabel('Email de connexion').fill(email);
  await page.getByLabel('Mot de passe de connexion').fill('FormationTest123!');
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.getByLabel('Identifiant de formation (facultatif)').fill(String(formation.id_formation));
  await page.getByRole('button', { name: 'Charger les préinscriptions' }).click();
  await expect(page.getByText(applicantEmail)).toBeVisible();
  const adminRequest = page.getByRole('article').filter({ hasText: applicantEmail });
  await expect(adminRequest).toContainText('Statut : Nouvelle');
  await expect(adminRequest).toContainText(updatedTitle);
  await adminRequest.getByLabel(/Statut de la demande/).selectOption('en_cours');
  await adminRequest.getByLabel(/Note interne de la demande/).fill('Personne contactée, rendez-vous prévu.');
  await adminRequest.getByRole('button', { name: 'Enregistrer la demande' }).click();
  await expect(adminRequest).toContainText('Statut : En cours');
  await expect(page.getByRole('status').filter({ hasText: 'La demande de préinscription a été mise à jour.' })).toBeVisible();
  await adminRequest.getByLabel(/Note interne de la demande/).fill('');
  const [cleared] = await Promise.all([
    page.waitForRequest((req) => req.method() === 'PATCH' && req.url().includes('/formations/preinscriptions/')),
    adminRequest.getByRole('button', { name: 'Enregistrer la demande' }).click(),
  ]);
  expect(cleared.postDataJSON()).toEqual({ note_interne: null });
  await expect(adminRequest.getByRole('button', { name: 'Enregistrer la demande' })).toBeDisabled();
  await adminRequest.getByLabel(/Statut de la demande/).selectOption('traitee');
  const [statusOnly] = await Promise.all([
    page.waitForRequest((req) => req.method() === 'PATCH' && req.url().includes('/formations/preinscriptions/')),
    adminRequest.getByRole('button', { name: 'Enregistrer la demande' }).click(),
  ]);
  expect(statusOnly.postDataJSON()).toEqual({ statut: 'traitee' });
  await expect(adminRequest).toContainText('Statut : Traitée');
  await page.getByLabel('Statut des demandes').selectOption('nouvelle');
  await page.getByRole('button', { name: 'Charger les préinscriptions' }).click();
  await expect(page.getByText('Aucune demande de préinscription pour ces filtres.')).toBeVisible();
  await page.getByLabel('Statut des demandes').selectOption('traitee');
  await page.getByRole('button', { name: 'Charger les préinscriptions' }).click();
  await expect(page.getByText(applicantEmail)).toBeVisible();
  await page.getByRole('button', { name: `Supprimer ${updatedTitle}`, exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('conflit');
  await expect(page.getByRole('heading', { name: updatedTitle, exact: true })).toBeVisible();

  // A formation with no preinscriptions can be removed through the UI.
  const login = await request.post('/api/v1/auth/login', { data: { email, mot_de_passe: 'FormationTest123!' } });
  const headers = { Authorization: `Bearer ${(await login.json()).data.access_token}` };
  const disposableTitle = `Formation supprimable ${unique()}`;
  const response = await request.post('/api/v1/formations', { data: { ...formationPayload, titre: disposableTitle }, headers });
  expect(response.status()).toBe(201);
  const disposable = (await response.json()).data;
  await page.getByRole('button', { name: 'Réinitialiser' }).click();
  await page.getByRole('button', { name: `Supprimer ${disposableTitle}`, exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Formation supprimée.' })).toBeVisible();
  expect((await request.get(`/api/v1/formations/${disposable.id_formation}`)).status()).toBe(404);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'Formation — Potentiel Réussite' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/formations-mobile.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('protected formation routes enforce anonymous and non-admin permissions and validate payloads', async ({ request, page }) => {
  const admin = await account(request);
  const member = await account(request, 'usager');
  const created = await request.post('/api/v1/formations', { data: formationPayload, headers: admin.headers });
  expect(created.status()).toBe(201);
  const id = (await created.json()).data.id_formation;
  const applicant = { nom: 'Test', prenom: 'Alex', email: member.email };
  expect((await request.post(`/api/v1/formations/${id}/preinscriptions`, { data: applicant })).status()).toBe(401);
  const submitted = await request.post(`/api/v1/formations/${id}/preinscriptions`, { data: applicant, headers: member.headers });
  expect(submitted.status()).toBe(201);
  const result = (await submitted.json()).data;
  expect(result).not.toHaveProperty('note_interne');
  const requestId = result.id_preinscription;
  for (const [headers, status] of [[{}, 401], [member.headers, 403]] as const) {
    expect((await request.post('/api/v1/formations', { data: formationPayload, headers })).status()).toBe(status);
    expect((await request.patch(`/api/v1/formations/${id}`, { data: { titre: 'Interdit' }, headers })).status()).toBe(status);
    expect((await request.delete(`/api/v1/formations/${id}`, { headers })).status()).toBe(status);
    expect((await request.get('/api/v1/formations/preinscriptions', { headers })).status()).toBe(status);
    expect((await request.patch(`/api/v1/formations/preinscriptions/${requestId}`, { data: { statut: 'en_cours' }, headers })).status()).toBe(status);
  }
  expect((await request.patch(`/api/v1/formations/${id}`, { data: {}, headers: admin.headers })).status()).toBe(422);
  expect((await request.post(`/api/v1/formations/${id}/preinscriptions`, { data: { ...applicant, email: 'invalide' }, headers: member.headers })).status()).toBe(422);
  for (const data of [{ statut: null }, { note_interne: 'x'.repeat(2001) }, {}]) {
    expect((await request.patch(`/api/v1/formations/preinscriptions/${requestId}`, { data, headers: admin.headers })).status()).toBe(422);
  }
  expect((await request.patch('/api/v1/formations/preinscriptions/999999', { data: { statut: 'traitee' }, headers: admin.headers })).status()).toBe(404);
  expect((await request.get('/api/v1/formations/0')).status()).toBe(422);
  expect((await request.get('/api/v1/formations/999999')).status()).toBe(404);
  await openFormations(page);
  await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
  await page.getByLabel('Email de connexion').fill(member.email);
  await page.getByLabel('Mot de passe de connexion').fill(member.mot_de_passe);
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await expect(page.getByText('Camille Test (usager)')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ajouter une formation' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Préinscriptions reçues' })).toHaveCount(0);
  await request.delete(`/api/v1/formations/${id}`, { headers: admin.headers });
});

test('withdrawal is confirmed, preserves history and permits resubmission without leaking between accounts', async ({ page, request }) => {
  const admin = await account(request);
  const member = await account(request, 'usager');
  const other = await account(request, 'usager');
  const formation = await createActionFormation(request, admin.headers);
  const endpoint = `/api/v1/formations/${formation.id_formation}/ma-preinscription`;
  const data = { nom: 'Test', prenom: 'Camille', email: member.email };
  expect((await request.get(endpoint)).status()).toBe(401);
  expect((await request.delete(endpoint)).status()).toBe(401);
  expect((await (await request.get(endpoint, { headers: member.headers })).json()).data).toBeNull();
  const submitted = await request.post(`/api/v1/formations/${formation.id_formation}/preinscriptions`, { headers: member.headers, data });
  expect(submitted.status()).toBe(201);
  const original = (await submitted.json()).data;
  await loginFormationAccount(page, member);
  let deletes = 0;
  page.on('request', (req) => {
    if (req.method() === 'DELETE' && new URL(req.url()).pathname === endpoint) deletes++;
  });
  await page.getByRole('button', { name: `Voir ${formation.titre}` }).click();
  const detail = page.getByRole('region', { name: 'Détail de la formation' });
  await expect(detail.getByText('Demande déjà envoyée', { exact: true })).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Envoyer ma préinscription' })).toHaveCount(0);
  page.once('dialog', (dialog) => dialog.dismiss());
  await detail.getByRole('button', { name: 'Retirer ma demande' }).click();
  expect(deletes).toBe(0);
  await expect(detail.getByText('Demande déjà envoyée', { exact: true })).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  const [withdrawal] = await Promise.all([
    page.waitForRequest((req) => req.method() === 'DELETE' && new URL(req.url()).pathname === endpoint),
    detail.getByRole('button', { name: 'Retirer ma demande' }).click(),
  ]);
  expect(withdrawal.postData()).toBeNull();
  expect(new URL(withdrawal.url()).search).toBe('');
  expect(withdrawal.headers()['authorization']).toMatch(/^Bearer /);
  await expect(detail.getByText('Votre demande a été retirée.')).toBeVisible();
  await expect(detail.getByText('Demande retirée', { exact: true })).toBeVisible();
  await detail.getByRole('button', { name: 'Envoyer ma préinscription' }).click();
  await expect(detail.getByText('Demande déjà envoyée', { exact: true })).toBeVisible();
  const history = (await (await request.get(`/api/v1/formations/preinscriptions?formation_id=${formation.id_formation}`, { headers: admin.headers })).json()).data;
  expect(history).toHaveLength(2);
  expect(history.find((item: { id_preinscription: number }) => item.id_preinscription === original.id_preinscription).statut).toBe('retiree');
  const latest = history.find((item: { statut: string }) => item.statut === 'nouvelle');
  expect(latest.id_preinscription).not.toBe(original.id_preinscription);
  expect((await request.patch(`/api/v1/formations/preinscriptions/${latest.id_preinscription}`, {
    headers: admin.headers, data: { statut: 'en_cours' },
  })).status()).toBe(200);
  await detail.getByRole('button', { name: 'Fermer la fiche' }).click();
  await page.getByRole('button', { name: `Voir ${formation.titre}` }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await detail.getByRole('button', { name: 'Retirer ma demande' }).click();
  await expect(detail.getByText('Votre demande a été retirée.')).toBeVisible();
  const mine = (await (await request.get(endpoint, { headers: member.headers })).json()).data;
  expect(mine.statut).toBe('retiree');
  expect(mine).not.toHaveProperty('note_interne');
  expect((await (await request.get(endpoint, { headers: other.headers })).json()).data).toBeNull();
  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await expect(detail.getByText('Demande retirée', { exact: true })).toHaveCount(0);
  await expect(detail.getByRole('button', { name: 'Se connecter pour se préinscrire' })).toBeVisible();
  await loginFormationAccount(page, other);
  await page.getByRole('button', { name: `Voir ${formation.titre}` }).click();
  await expect(detail.getByLabel('Email', { exact: true })).toHaveValue(other.email);
  await expect(detail.getByRole('button', { name: 'Retirer ma demande' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Mon espace personnel', exact: true })).toHaveCount(0);
});

test('admin can refuse without a note, while withdrawn requests only allow internal-note edits', async ({ page, request }) => {
  const admin = await account(request);
  const member = await account(request, 'usager');
  const withdrawnMember = await account(request, 'usager');
  const formation = await createActionFormation(request, admin.headers);
  const createFor = async (person: typeof member) => {
    const response = await request.post(`/api/v1/formations/${formation.id_formation}/preinscriptions`, {
      headers: person.headers, data: { nom: 'Test', prenom: 'Camille', email: person.email },
    });
    expect(response.status()).toBe(201);
    return (await response.json()).data;
  };
  const pending = await createFor(member);
  const withdrawn = await createFor(withdrawnMember);
  expect((await request.delete(`/api/v1/formations/${formation.id_formation}/ma-preinscription`, { headers: withdrawnMember.headers })).status()).toBe(200);
  await loginFormationAccount(page, admin);
  await page.getByLabel('Identifiant de formation (facultatif)').fill(String(formation.id_formation));
  await page.getByRole('button', { name: 'Charger les préinscriptions' }).click();
  const row = page.getByRole('article', { name: `Demande #${pending.id_preinscription}` });
  await expect(row).toContainText('Statut : Nouvelle');
  await expect(row.getByLabel(/Statut de la demande/).getByRole('option', { name: 'Retirée' })).toHaveCount(0);
  page.once('dialog', (dialog) => dialog.dismiss());
  await row.getByRole('button', { name: 'Refuser la demande' }).click();
  await expect(row).toContainText('Statut : Nouvelle');
  page.once('dialog', (dialog) => dialog.accept());
  const [refusal] = await Promise.all([
    page.waitForRequest((req) => req.method() === 'PATCH' && req.url().endsWith(`/preinscriptions/${pending.id_preinscription}`)),
    row.getByRole('button', { name: 'Refuser la demande' }).click(),
  ]);
  expect(refusal.postDataJSON()).toEqual({ statut: 'refusee' });
  await expect(row).toContainText('Statut : Refusée');
  await expect(row.getByLabel(/Note interne/)).toHaveValue('');
  await page.getByLabel('Statut des demandes').selectOption('refusee');
  await page.getByRole('button', { name: 'Charger les préinscriptions' }).click();
  await expect(row).toBeVisible();
  await page.getByLabel('Statut des demandes').selectOption('retiree');
  await page.getByRole('button', { name: 'Charger les préinscriptions' }).click();
  const historyRow = page.getByRole('article', { name: `Demande #${withdrawn.id_preinscription}` });
  await expect(historyRow).toContainText('Statut : Retirée');
  await expect(historyRow.getByLabel(/Statut de la demande/)).toHaveCount(0);
  await expect(historyRow.getByRole('button', { name: 'Refuser la demande' })).toHaveCount(0);
  await historyRow.getByLabel(/Note interne/).fill('Retrait enregistré dans l’historique.');
  const [noteEdit] = await Promise.all([
    page.waitForRequest((req) => req.method() === 'PATCH' && req.url().endsWith(`/preinscriptions/${withdrawn.id_preinscription}`)),
    historyRow.getByRole('button', { name: 'Enregistrer la demande' }).click(),
  ]);
  expect(noteEdit.postDataJSON()).toEqual({ note_interne: 'Retrait enregistré dans l’historique.' });
  await expect(historyRow.getByRole('button', { name: 'Enregistrer la demande' })).toBeDisabled();
  expect((await request.patch(`/api/v1/formations/preinscriptions/${withdrawn.id_preinscription}`, {
    headers: admin.headers, data: { statut: 'en_cours' },
  })).status()).toBe(409);
  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await loginFormationAccount(page, member);
  await page.getByRole('button', { name: `Voir ${formation.titre}` }).click();
  const detail = page.getByRole('region', { name: 'Détail de la formation' });
  await expect(detail.getByText('Demande refusée', { exact: true })).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Envoyer ma préinscription' })).toHaveCount(0);
  await expect(detail.getByRole('button', { name: 'Retirer ma demande' })).toHaveCount(0);
  await expect(page.getByText('Retrait enregistré dans l’historique.')).toHaveCount(0);
  expect((await request.post(`/api/v1/formations/${formation.id_formation}/preinscriptions`, {
    headers: member.headers, data: { nom: 'Test', prenom: 'Camille', email: member.email },
  })).status()).toBe(409);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/formation-refused-mobile.png', fullPage: true });
});

test('a withdrawal conflict reloads the final state instead of restoring a submission form', async ({ page, request }) => {
  const admin = await account(request);
  const member = await account(request, 'usager');
  const formation = await createActionFormation(request, admin.headers);
  const submitted = await request.post(`/api/v1/formations/${formation.id_formation}/preinscriptions`, {
    headers: member.headers, data: { nom: 'Test', prenom: 'Camille', email: member.email },
  });
  expect(submitted.status()).toBe(201);
  const original = (await submitted.json()).data;
  await loginFormationAccount(page, member);
  await page.getByRole('button', { name: `Voir ${formation.titre}` }).click();
  const detail = page.getByRole('region', { name: 'Détail de la formation' });
  await expect(detail.getByRole('button', { name: 'Retirer ma demande' })).toBeVisible();
  expect((await request.patch(`/api/v1/formations/preinscriptions/${original.id_preinscription}`, {
    headers: admin.headers, data: { statut: 'traitee' },
  })).status()).toBe(200);
  page.once('dialog', (dialog) => dialog.accept());
  await detail.getByRole('button', { name: 'Retirer ma demande' }).click();
  await expect(detail.getByRole('alert')).toContainText('Votre demande ne peut plus être retirée.');
  await expect(detail.getByText('Demande traitée', { exact: true })).toBeVisible();
  await expect(detail.getByText('Une demande traitée ne signifie pas une admission confirmée.')).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Retirer ma demande' })).toHaveCount(0);
  await expect(detail.getByRole('button', { name: 'Envoyer ma préinscription' })).toHaveCount(0);
});
