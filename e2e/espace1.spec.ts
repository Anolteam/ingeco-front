import { expect, test } from '@playwright/test';

const uniqueEmail = (prefix: string) =>
  `${prefix}.${Date.now()}-${Math.random().toString(36).slice(2, 7)}@ingeco.fr`;

test.describe('Espace 1 — Mon espace personnel & RGPD flows', () => {
  test('guest sees legal modals from footer and is redirected to auth when toggling a favorite', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'INGECO CONNECT' })).toBeVisible();

    // Footer Mentions Légales modal
    await page.getByRole('button', { name: 'Mentions Légales' }).click();
    const mentionsDialog = page.getByRole('dialog');
    await expect(mentionsDialog).toBeVisible();
    await expect(mentionsDialog.getByRole('heading', { name: 'Mentions légales' })).toBeVisible();
    await page.getByRole('button', { name: 'Fermer la fenêtre légale' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Guest clicking favorite on first job offer opens AuthSwitch
    const firstCard = page.locator('[data-slot="job-listing-card"]').first();
    const offerTitle = (await firstCard.locator('[data-slot="job-listing-title"]').innerText()).trim();
    await firstCard
      .getByRole('button', {
        name: `Ajouter ${offerTitle} aux favoris (connexion requise)`,
      })
      .click();

    await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
  });

  test('full Espace 1 journey: register with RGPD modal, profile update + reload, favorites, démarches, password change + reset, and account deletion', async ({
    page,
  }) => {
    const email = uniqueEmail('usager');

    await page.goto('/');

    // 1. Register (with Politique de Confidentialité RGPD modal verification)
    await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
    await page.getByRole('button', { name: 'Créer un compte' }).click();

    await page.getByRole('button', { name: 'politique de confidentialité (RGPD)' }).click();
    const privacyDialog = page.getByRole('dialog');
    await expect(privacyDialog).toBeVisible();
    await expect(
      privacyDialog.getByRole('heading', { name: 'Politique de confidentialité (RGPD)' }),
    ).toBeVisible();
    await expect(privacyDialog).toContainText(/droit à l’effacement/i);
    await page.getByRole('button', { name: "J'ai compris" }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByLabel('Prénom', { exact: true }).fill('Karim');
    await page.getByLabel('Nom', { exact: true }).fill('Benali');
    await page.getByLabel("Email d'inscription").fill(email);
    await page.getByLabel("Mot de passe d'inscription").fill('InitialPass123!');
    await page.getByLabel('Type de profil').selectOption('usager');
    await page.getByRole('checkbox', { name: /politique de confidentialité/i }).check();
    await page.getByRole('button', { name: "S'inscrire" }).click();

    // 2. Login and open Mon espace personnel
    await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
    await page.getByLabel('Email de connexion').fill(email);
    await page.getByLabel('Mot de passe de connexion').fill('InitialPass123!');
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page.getByText('Karim Benali (usager)')).toBeVisible();
    await page.getByRole('button', { name: 'Mon espace personnel' }).click();
    await expect(page.getByRole('heading', { name: 'Mon espace personnel' })).toBeVisible();

    // 3. Update profile and verify persistence across page reload
    await page.getByLabel(/Commune de résidence/i).fill('Bobigny');
    await page.getByLabel('Votre situation actuelle').selectOption('demandeur_emploi');
    await page.getByLabel(/centres d'intérêt/i).fill('Logistique, Numérique');
    await page.getByLabel(/accompagnement prioritaire/i).check();
    await page.getByRole('button', { name: 'Enregistrer mon profil' }).click();

    await expect(page.getByRole('status')).toHaveText('Profil mis à jour avec succès.');

    await page.reload();
    await page.getByRole('button', { name: 'Mon espace personnel' }).click();
    await expect(page.getByLabel(/Commune de résidence/i)).toHaveValue('Bobigny');
    await expect(page.getByLabel('Votre situation actuelle')).toHaveValue('demandeur_emploi');
    await expect(page.getByLabel(/centres d'intérêt/i)).toHaveValue('Logistique, Numérique');
    await expect(page.getByLabel(/accompagnement prioritaire/i)).toBeChecked();

    // 4. Toggle job offer favorite on JobListing, verify in Favoris tab, and remove it
    await page.getByRole('button', { name: "Retour aux offres d'emploi" }).click();
    const firstCard = page.locator('[data-slot="job-listing-card"]').first();
    const offerTitle = (await firstCard.locator('[data-slot="job-listing-title"]').innerText()).trim();

    await firstCard.getByRole('button', { name: `Ajouter ${offerTitle} aux favoris` }).click();
    await expect(
      firstCard.getByRole('button', { name: `Retirer ${offerTitle} des favoris` }),
    ).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: 'Mon espace personnel' }).click();
    await page.getByRole('tab', { name: 'Favoris' }).click();
    const tabPanel = page.getByRole('tabpanel');
    await expect(tabPanel).toContainText(offerTitle);

    await tabPanel.getByRole('button', { name: `Retirer ${offerTitle} des favoris` }).click();
    await expect(tabPanel).toContainText('Aucun favori enregistré dans cette catégorie.');

    // 5. Create démarche, filter by type/status, and update its status
    await page.getByRole('tab', { name: 'Démarches' }).click();
    await page.getByLabel('Type de démarche').selectOption('candidature_emploi');
    await page.getByLabel('Numéro de référence (optionnel)').fill('42');
    await page.getByRole('button', { name: 'Ajouter la démarche' }).click();

    await expect(page.locator('[data-slot="demarche-item"]')).toHaveCount(1);
    await expect(tabPanel).toContainText('Réf. #42');

    await page.getByLabel('Type de démarche').selectOption('preinscription_formation');
    await page.getByRole('button', { name: 'Ajouter la démarche' }).click();
    await expect(page.locator('[data-slot="demarche-item"]')).toHaveCount(2);

    await page.getByLabel('Filtrer par type').selectOption('candidature_emploi');
    await expect(page.locator('[data-slot="demarche-item"]')).toHaveCount(1);
    await page.getByLabel('Filtrer par statut').selectOption('en_cours');
    await expect(tabPanel).toContainText('Aucune démarche enregistrée pour ces critères.');

    await page.getByLabel('Filtrer par type').selectOption('');
    await page.getByLabel('Filtrer par statut').selectOption('');
    await expect(page.locator('[data-slot="demarche-item"]')).toHaveCount(2);

    const jobDemarcheItem = page
      .locator('[data-slot="demarche-item"]')
      .filter({ hasText: 'Réf. #42' });
    const statusSelect = jobDemarcheItem.getByLabel('Statut de la démarche');
    await expect(statusSelect.locator('option[value="validee"]')).toHaveCount(0);
    await statusSelect.selectOption('en_cours');
    await expect(jobDemarcheItem).toContainText('En cours');

    // 6. Change password, logout, forgot-password + reset token, login with new password
    await page.getByRole('tab', { name: 'Profil' }).click();
    await page.getByLabel('Mot de passe actuel').fill('InitialPass123!');
    await page.getByLabel('Nouveau mot de passe', { exact: true }).fill('UpdatedPass123!');
    await page.getByLabel('Confirmer le nouveau mot de passe').fill('UpdatedPass123!');
    await page.getByRole('button', { name: 'Mettre à jour le mot de passe' }).click();
    await expect(page.getByRole('status')).toHaveText('Mot de passe modifié avec succès.');

    await page.getByRole('button', { name: 'Déconnexion' }).click();
    await expect(page.getByRole('button', { name: 'Connexion / Inscription' })).toBeVisible();

    await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
    await page.getByRole('button', { name: 'Mot de passe oublié ?' }).click();
    await expect(page.getByRole('heading', { name: 'Mot de passe oublié' })).toBeVisible();

    await page.getByLabel('Email de récupération').fill(email);
    await page.getByRole('button', { name: 'Recevoir un jeton' }).click();

    await expect(
      page.getByRole('heading', { name: 'Réinitialiser le mot de passe' }),
    ).toBeVisible();
    await expect(page.getByLabel('Jeton de réinitialisation')).not.toHaveValue('');

    await page.getByLabel('Nouveau mot de passe').fill('FinalResetPass123!');
    await page.getByRole('button', { name: 'Réinitialiser le mot de passe' }).click();

    await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
    await page.getByLabel('Email de connexion').fill(email);
    await page.getByLabel('Mot de passe de connexion').fill('FinalResetPass123!');
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByText('Karim Benali (usager)')).toBeVisible();

    // 7. Delete account via native <dialog> confirmation modal
    await page.getByRole('button', { name: 'Mon espace personnel' }).click();
    await page.getByRole('button', { name: 'Supprimer mon compte' }).click();

    const deleteDialog = page.getByRole('dialog');
    await expect(deleteDialog).toBeVisible();
    await expect(
      deleteDialog.getByRole('heading', { name: 'Confirmer la suppression de votre compte' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Annuler' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'Supprimer mon compte' }).click();
    await page.getByRole('button', { name: 'Confirmer la suppression définitive' }).click();

    await expect(
      page.getByRole('heading', { name: "Offres d'emploi et d'insertion" }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Connexion / Inscription' })).toBeVisible();

    // Confirm deleted user cannot log back in
    await page.getByRole('button', { name: 'Connexion / Inscription' }).click();
    await page.getByLabel('Email de connexion').fill(email);
    await page.getByLabel('Mot de passe de connexion').fill('FinalResetPass123!');
    await page.getByRole('button', { name: 'Se connecter' }).click();
    await expect(page.getByRole('alert')).toContainText('Invalid email or password');
  });
});
