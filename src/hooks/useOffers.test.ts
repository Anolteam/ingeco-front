import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { offerService } from '../services/offerService';
import type { Offer } from '../types/offer';
import { useOffers } from './useOffers';

vi.mock('../services/offerService', () => ({
  offerService: {
    getAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const makeOffer = (id: number): Offer => ({
  id_offre: id,
  created_by: 1,
  intitule_poste: `Offre ${id}`,
  description: `Description ${id}`,
  type_contrat: 'CDI',
  nom_entreprise: 'Ingeco 93',
  localisation: 'Bobigny (93)',
  date_publication: '2026-11-16',
  statut: 'active',
  tags: ['Insertion'],
  updated_at: '2026-11-16T10:00:00Z',
});

const service = vi.mocked(offerService);

describe('useOffers', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('loads offers on mount', async () => {
    service.getAll.mockResolvedValue([makeOffer(1)]);

    const { result } = renderHook(() => useOffers());

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.offers).toEqual([makeOffer(1)]);
    expect(result.current.error).toBeNull();
  });

  it('captures fetch error messages', async () => {
    service.getAll.mockRejectedValue(new Error('Backend unreachable'));

    const { result } = renderHook(() => useOffers());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBe('Backend unreachable');
  });

  it('uses fallback fetch error message for non-Error values', async () => {
    service.getAll.mockRejectedValue('boom');

    const { result } = renderHook(() => useOffers());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBe("Impossible de charger les offres d'emploi");
  });

  it('addOffer appends created offer and handles errors', async () => {
    service.getAll.mockResolvedValue([makeOffer(1)]);
    service.create.mockResolvedValue(makeOffer(2));

    const { result } = renderHook(() => useOffers());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.addOffer(
        {
          intitule_poste: 'Offre 2',
          description: 'Desc',
          type_contrat: 'CDI',
          nom_entreprise: 'Ingeco',
          localisation: 'Bobigny',
        },
        'jwt-token',
      );
    });

    expect(result.current.offers.map((o) => o.id_offre)).toEqual([2, 1]);

    service.create.mockRejectedValueOnce(new Error('Forbidden'));
    await act(async () => {
      await expect(
        result.current.addOffer(
          {
            intitule_poste: 'Offre 3',
            description: 'Desc',
            type_contrat: 'CDI',
            nom_entreprise: 'Ingeco',
            localisation: 'Bobigny',
          },
          'jwt-token',
        ),
      ).rejects.toThrow('Forbidden');
    });
    expect(result.current.error).toBe('Forbidden');
  });

  it('addOffer uses fallback message for non-Error failure', async () => {
    service.getAll.mockResolvedValue([]);
    service.create.mockRejectedValue('nope');

    const { result } = renderHook(() => useOffers());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await expect(
        result.current.addOffer(
          {
            intitule_poste: 'Offre',
            description: 'Desc',
            type_contrat: 'CDI',
            nom_entreprise: 'Ingeco',
            localisation: 'Bobigny',
          },
          'jwt-token',
        ),
      ).rejects.toBe('nope');
    });
    expect(result.current.error).toBe("Impossible de créer l'offre d'emploi");
  });

  it('editOffer replaces updated offer and handles errors', async () => {
    service.getAll.mockResolvedValue([makeOffer(1)]);
    const updated = { ...makeOffer(1), intitule_poste: 'Offre modifiée' };
    service.update.mockResolvedValue(updated);

    const { result } = renderHook(() => useOffers());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.editOffer(1, { intitule_poste: 'Offre modifiée' }, 'jwt-token');
    });
    expect(result.current.offers[0].intitule_poste).toBe('Offre modifiée');

    service.update.mockRejectedValueOnce(new Error('Update failed'));
    await act(async () => {
      await expect(
        result.current.editOffer(1, { intitule_poste: 'X' }, 'jwt-token'),
      ).rejects.toThrow('Update failed');
    });
    expect(result.current.error).toBe('Update failed');

    service.update.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(
        result.current.editOffer(1, { intitule_poste: 'X' }, 'jwt-token'),
      ).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe("Impossible de modifier l'offre d'emploi");
  });

  it('removeOffer deletes offer and handles errors', async () => {
    service.getAll.mockResolvedValue([makeOffer(1), makeOffer(2)]);
    service.delete.mockResolvedValue(undefined);

    const { result } = renderHook(() => useOffers());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.removeOffer(1, 'jwt-token');
    });
    expect(result.current.offers.map((o) => o.id_offre)).toEqual([2]);

    service.delete.mockRejectedValueOnce(new Error('Delete denied'));
    await act(async () => {
      await expect(result.current.removeOffer(2, 'jwt-token')).rejects.toThrow('Delete denied');
    });
    expect(result.current.error).toBe('Delete denied');

    service.delete.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(result.current.removeOffer(2, 'jwt-token')).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe("Impossible de supprimer l'offre d'emploi");
  });

  it('refresh reloads offers', async () => {
    service.getAll.mockResolvedValueOnce([]).mockResolvedValueOnce([makeOffer(3)]);

    const { result } = renderHook(() => useOffers());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.offers).toEqual([makeOffer(3)]);
  });
});
