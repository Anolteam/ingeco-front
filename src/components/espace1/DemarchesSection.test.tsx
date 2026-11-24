import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UserRead } from '../../types/auth';
import type { DemarcheRead } from '../../types/demarche';
import { DemarchesSection } from './DemarchesSection';

const standardUser: UserRead = {
  id_utilisateur: 1,
  nom: 'Benali',
  prenom: 'Karim',
  email: 'karim@example.com',
  type_profil: 'usager',
  date_creation: '2026-11-16',
};

const adminUser: UserRead = {
  ...standardUser,
  id_utilisateur: 99,
  type_profil: 'admin',
};

const sampleDemarches: DemarcheRead[] = [
  {
    id_demarche: 1,
    id_utilisateur: 1,
    type_demarche: 'candidature_emploi',
    reference_id: 12,
    statut_demarche: 'en_attente',
    date_mise_a_jour: '2026-11-20T09:00:00Z',
  },
  {
    id_demarche: 2,
    id_utilisateur: 1,
    type_demarche: 'preinscription_formation',
    reference_id: null,
    statut_demarche: 'en_cours',
    date_mise_a_jour: '2026-11-24T14:00:00Z',
  },
];

describe('DemarchesSection', () => {
  it('renders démarches sorted chronologically descending and formats dates in fr-FR', () => {
    render(
      <DemarchesSection
        demarches={sampleDemarches}
        currentUser={standardUser}
        onCreateDemarche={vi.fn()}
        onUpdateStatus={vi.fn()}
      />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Préinscription à une formation');
    expect(items[0]).toHaveTextContent('24/11/2026');
    expect(items[1]).toHaveTextContent('Candidature à un emploi');
    expect(items[1]).toHaveTextContent('Réf. #12');
    expect(items[1]).toHaveTextContent('20/11/2026');
  });

  it('restricts validee/rejetee status options for non-admin users and allows them for admin', async () => {
    const onUpdateStatus = vi.fn().mockResolvedValue(sampleDemarches[0]);
    const user = userEvent.setup();

    const { rerender } = render(
      <DemarchesSection
        demarches={[sampleDemarches[0]]}
        currentUser={standardUser}
        onCreateDemarche={vi.fn()}
        onUpdateStatus={onUpdateStatus}
      />,
    );

    const statusSelect = screen.getByLabelText('Statut de la démarche');
    const optionValues = Array.from(statusSelect.querySelectorAll('option')).map(
      (opt) => (opt as HTMLOptionElement).value,
    );
    expect(optionValues).toEqual(['en_attente', 'en_cours', 'terminee']);
    expect(optionValues).not.toContain('validee');
    expect(optionValues).not.toContain('rejetee');

    await user.selectOptions(statusSelect, 'en_cours');
    await waitFor(() =>
      expect(onUpdateStatus).toHaveBeenCalledWith(1, { statut_demarche: 'en_cours' }),
    );

    rerender(
      <DemarchesSection
        demarches={[sampleDemarches[0]]}
        currentUser={adminUser}
        onCreateDemarche={vi.fn()}
        onUpdateStatus={onUpdateStatus}
      />,
    );

    const adminOptions = Array.from(
      screen.getByLabelText('Statut de la démarche').querySelectorAll('option'),
    ).map((opt) => (opt as HTMLOptionElement).value);
    expect(adminOptions).toContain('validee');
    expect(adminOptions).toContain('rejetee');

    await user.selectOptions(screen.getByLabelText('Statut de la démarche'), 'validee');
    await waitFor(() =>
      expect(onUpdateStatus).toHaveBeenCalledWith(1, { statut_demarche: 'validee' }),
    );
  });

  it('filters démarches by type and status and notifies onFiltersChange', async () => {
    const onFiltersChange = vi.fn();
    const user = userEvent.setup();

    render(
      <DemarchesSection
        demarches={sampleDemarches}
        currentUser={standardUser}
        onFiltersChange={onFiltersChange}
        onCreateDemarche={vi.fn()}
        onUpdateStatus={vi.fn()}
      />,
    );

    await user.selectOptions(screen.getByLabelText('Filtrer par type'), 'candidature_emploi');
    expect(onFiltersChange).toHaveBeenCalledWith({ type_demarche: 'candidature_emploi' });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Réf. #12')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filtrer par statut'), 'terminee');
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      type_demarche: 'candidature_emploi',
      statut_demarche: 'terminee',
    });
    expect(screen.getByText('Aucune démarche enregistrée pour ces critères.')).toBeInTheDocument();
  });

  it('validates reference_id and creates a new démarche', async () => {
    const onCreateDemarche = vi.fn().mockResolvedValue(sampleDemarches[0]);
    const user = userEvent.setup();

    render(
      <DemarchesSection
        demarches={[]}
        currentUser={standardUser}
        onCreateDemarche={onCreateDemarche}
        onUpdateStatus={vi.fn()}
      />,
    );

    const refInput = screen.getByLabelText('Numéro de référence (optionnel)');
    await user.type(refInput, '0');
    await user.click(screen.getByRole('button', { name: 'Ajouter la démarche' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le numéro de référence doit être un entier positif.',
    );
    expect(onCreateDemarche).not.toHaveBeenCalled();

    await user.clear(refInput);
    await user.selectOptions(screen.getByLabelText('Type de démarche'), 'demande_depannage');
    await user.type(refInput, '45');
    await user.click(screen.getByRole('button', { name: 'Ajouter la démarche' }));

    await waitFor(() =>
      expect(onCreateDemarche).toHaveBeenCalledWith({
        type_demarche: 'demande_depannage',
        reference_id: 45,
      }),
    );
    expect(refInput).toHaveValue(null);
  });

  it('displays loading and error states cleanly and disables already-validated status for non-admin', () => {
    const validatedDemarche: DemarcheRead = {
      ...sampleDemarches[0],
      statut_demarche: 'validee',
    };

    const { rerender } = render(
      <DemarchesSection
        demarches={[validatedDemarche]}
        currentUser={standardUser}
        error="Erreur démarches"
        onCreateDemarche={vi.fn()}
        onUpdateStatus={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Erreur démarches');
    const valideeOption = screen
      .getByLabelText('Statut de la démarche')
      .querySelector('option[value="validee"]') as HTMLOptionElement;
    expect(valideeOption).toBeDisabled();

    rerender(
      <DemarchesSection
        demarches={[]}
        currentUser={standardUser}
        loading
        onCreateDemarche={vi.fn()}
        onUpdateStatus={vi.fn()}
      />,
    );
    expect(screen.getByText('Chargement de vos démarches...')).toBeInTheDocument();
  });
});
