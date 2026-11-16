import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { offerService } from './offerService';
import type { Offer } from '../types/offer';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const sampleOffer: Offer = {
  id_offre: 1,
  created_by: 10,
  intitule_poste: 'Préparateur de commandes',
  description: 'Poste en logistique à Saint-Denis.',
  type_contrat: 'CDI',
  nom_entreprise: 'LogiPlateforme 93',
  localisation: 'Saint-Denis (93)',
  salaire: '1 850 € brut',
  niveau_etude_requis: 'Sans diplôme',
  contact_recruteur: 'rh@logi93.fr',
  date_publication: '2026-11-16',
  date_fermeture_candidature: null,
  statut: 'active',
  tags: ['Logistique', 'Temps plein'],
  updated_at: '2026-11-16T10:00:00Z',
};

const mockedClient = vi.mocked(apiClient);

describe('offerService', () => {
  beforeEach(() => {
    mockedClient.mockReset();
  });

  it('getAll fetches /offers when no filters are provided', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleOffer] });

    await expect(offerService.getAll()).resolves.toEqual([sampleOffer]);
    expect(mockedClient).toHaveBeenCalledWith('/offers');
  });

  it('getAll appends query parameters when filters are provided', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleOffer] });

    await offerService.getAll({
      type_contrat: 'CDI',
      localisation: 'Saint-Denis',
      search: 'logistique',
    });

    expect(mockedClient).toHaveBeenCalledWith(
      '/offers?type_contrat=CDI&localisation=Saint-Denis&search=logistique',
    );
  });

  it('getById returns a single offer', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleOffer });

    await expect(offerService.getById(1)).resolves.toEqual(sampleOffer);
    expect(mockedClient).toHaveBeenCalledWith('/offers/1');
  });

  it('create sends POST with Bearer token', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleOffer });

    const dto = {
      intitule_poste: 'Préparateur de commandes',
      description: 'Poste en logistique à Saint-Denis.',
      type_contrat: 'CDI' as const,
      nom_entreprise: 'LogiPlateforme 93',
      localisation: 'Saint-Denis (93)',
    };

    await expect(offerService.create(dto, 'jwt-token')).resolves.toEqual(sampleOffer);
    expect(mockedClient).toHaveBeenCalledWith('/offers', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt-token' },
      body: JSON.stringify(dto),
    });
  });

  it('update sends PUT with Bearer token', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleOffer });

    await expect(
      offerService.update(1, { intitule_poste: 'Chef équipe' }, 'jwt-token'),
    ).resolves.toEqual(sampleOffer);

    expect(mockedClient).toHaveBeenCalledWith('/offers/1', {
      method: 'PUT',
      headers: { Authorization: 'Bearer jwt-token' },
      body: JSON.stringify({ intitule_poste: 'Chef équipe' }),
    });
  });

  it('delete sends DELETE with Bearer token', async () => {
    mockedClient.mockResolvedValue({ success: true, data: null });

    await expect(offerService.delete(1, 'jwt-token')).resolves.toBeUndefined();
    expect(mockedClient).toHaveBeenCalledWith('/offers/1', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });
});
