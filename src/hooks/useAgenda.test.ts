import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAgenda } from './useAgenda';
import { evenementService } from '../services/evenementService';
import { makeEvenement } from '../test/agendaFixtures';
import type { Inscription } from '../types/agenda';

vi.mock('../services/evenementService', () => ({
  evenementService: {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    getMyInscriptions: vi.fn(),
    register: vi.fn(),
    cancelRegistration: vi.fn(),
  },
}));

const mocked = vi.mocked(evenementService);

const inscription: Inscription = {
  id_inscription: 5,
  id_evenement: 1,
  id_utilisateur: 2,
  date_inscription: '2026-12-01T09:00:00',
  statut_inscription: 'confirmee',
};

describe('useAgenda', () => {
  beforeEach(() => vi.resetAllMocks());

  it('loads events and the user registrations', async () => {
    mocked.getAll.mockResolvedValue([makeEvenement()]);
    mocked.getMyInscriptions.mockResolvedValue([
      inscription,
      { ...inscription, id_inscription: 6, id_evenement: 2, statut_inscription: 'annulee' },
    ]);

    const { result } = renderHook(() => useAgenda('jwt'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await waitFor(() => expect(result.current.inscriptions).toHaveLength(2));
    expect(result.current.evenements).toHaveLength(1);
    expect([...result.current.registeredIds]).toEqual([1]);
  });

  it('clears registrations without token and on fetch failure', async () => {
    mocked.getAll.mockRejectedValue(new Error('Agenda indisponible'));
    const { result } = renderHook(() => useAgenda(null));
    await waitFor(() => expect(result.current.error).toBe('Agenda indisponible'));
    expect(mocked.getMyInscriptions).not.toHaveBeenCalled();

    mocked.getAll.mockRejectedValue('x');
    await act(() => result.current.refresh());
    expect(result.current.error).toBe("Impossible de charger l'agenda");

    await act(() => result.current.register(1));
    await act(() => result.current.cancelRegistration(1));
    await act(() => result.current.addEvenement(makeEvenement()));
    await act(() => result.current.removeEvenement(1));
    expect(mocked.register).not.toHaveBeenCalled();
    expect(mocked.create).not.toHaveBeenCalled();

    mocked.getMyInscriptions.mockRejectedValue(new Error('401'));
    const withToken = renderHook(() => useAgenda('bad'));
    await waitFor(() => expect(mocked.getMyInscriptions).toHaveBeenCalled());
    expect(withToken.result.current.inscriptions).toEqual([]);
  });

  it('registers and cancels in one click, refreshing seat counters', async () => {
    mocked.getAll.mockResolvedValue([makeEvenement()]);
    mocked.getMyInscriptions.mockResolvedValue([]);
    mocked.register.mockResolvedValue(inscription);
    mocked.getById.mockResolvedValueOnce(makeEvenement({ nb_inscrits: 4, places_restantes: 11 }));

    const { result } = renderHook(() => useAgenda('jwt'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(() => result.current.register(1));
    expect(result.current.registeredIds.has(1)).toBe(true);
    expect(result.current.evenements[0].places_restantes).toBe(11);
    expect(result.current.successMessage).toBe('Votre inscription est confirmée.');

    mocked.cancelRegistration.mockResolvedValue({ ...inscription, statut_inscription: 'annulee' });
    mocked.getById.mockResolvedValueOnce(makeEvenement());
    await act(() => result.current.cancelRegistration(1));
    expect(result.current.registeredIds.has(1)).toBe(false);
    expect(result.current.successMessage).toBe('Votre inscription est annulée.');

    act(() => result.current.clearFeedback());
    expect(result.current.successMessage).toBeNull();

    mocked.register.mockRejectedValue(new Error('Complet'));
    await act(() => result.current.register(1));
    expect(result.current.error).toBe('Complet');
    mocked.register.mockRejectedValue('x');
    await act(() => result.current.register(1));
    expect(result.current.error).toBe("Impossible de vous inscrire à l'événement");

    mocked.cancelRegistration.mockRejectedValue('x');
    await act(() => result.current.cancelRegistration(1));
    expect(result.current.error).toBe("Impossible d'annuler l'inscription");
    expect(result.current.pendingId).toBeNull();
  });

  it('publishes and deletes events', async () => {
    const early = makeEvenement({ id_evenement: 3, date_debut: '2026-12-01T08:00:00' });
    mocked.getAll.mockResolvedValue([makeEvenement()]);
    mocked.getMyInscriptions.mockResolvedValue([]);
    mocked.create.mockResolvedValue(early);
    mocked.delete.mockResolvedValue(undefined);

    const { result } = renderHook(() => useAgenda('jwt'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(() => result.current.addEvenement(early));
    expect(result.current.evenements.map((e) => e.id_evenement)).toEqual([3, 1]);

    await act(() => result.current.removeEvenement(1));
    expect(result.current.evenements.map((e) => e.id_evenement)).toEqual([3]);

    mocked.create.mockRejectedValue('x');
    await act(async () => {
      await expect(result.current.addEvenement(early)).rejects.toBe('x');
    });
    expect(result.current.error).toBe("Impossible de publier l'événement");
    mocked.delete.mockRejectedValue('x');
    await act(() => result.current.removeEvenement(3));
    expect(result.current.error).toBe("Impossible de supprimer l'événement");
  });
});
