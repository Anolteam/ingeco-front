import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { formationService } from './formationService';
import type { FormationInput } from '../types/formation';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));
const client = vi.mocked(apiClient);
const input: FormationInput = {
  titre: 'Atelier', description: 'Description', objectifs: 'Objectifs', prerequis: 'Aucun',
  duree: '21 heures', prise_en_charge_financiere: 'Gratuit', categorie: 'formation',
};

describe('formationService API contract', () => {
  beforeEach(() => {
    client.mockReset();
    client.mockResolvedValue({ data: [] });
  });

  it('sends search and category to the server and skips blank search', async () => {
    await formationService.getAll({ search: '  Numérique & emploi  ', categorie: 'competences_cles' });
    expect(client).toHaveBeenLastCalledWith('/formations?categorie=competences_cles&search=Num%C3%A9rique+%26+emploi');
    await formationService.getAll({ search: ' ' });
    expect(client).toHaveBeenLastCalledWith('/formations');
    await formationService.getAll();
    expect(client).toHaveBeenLastCalledWith('/formations');
  });

  it('uses the detail route and sends authenticated POST, PATCH and DELETE requests', async () => {
    client.mockResolvedValue({ data: input });
    await expect(formationService.getById(3)).resolves.toEqual(input);
    expect(client).toHaveBeenLastCalledWith('/formations/3');
    await expect(formationService.create(input, 'jwt')).resolves.toEqual(input);
    expect(client).toHaveBeenLastCalledWith('/formations', {
      method: 'POST', body: JSON.stringify(input), headers: { Authorization: 'Bearer jwt' },
    });
    await formationService.update(3, { titre: 'Modifié' }, 'jwt');
    expect(client).toHaveBeenLastCalledWith('/formations/3', {
      method: 'PATCH', body: JSON.stringify({ titre: 'Modifié' }), headers: { Authorization: 'Bearer jwt' },
    });
    await formationService.delete(3, 'jwt');
    expect(client).toHaveBeenLastCalledWith('/formations/3', {
      method: 'DELETE', headers: { Authorization: 'Bearer jwt' },
    });
  });

  it('authenticates preinscription and sends only the five permitted contact fields', async () => {
    const applicant = {
      nom: 'Dupont', prenom: 'Alex', email: 'alex@example.com', telephone: '', message: '',
      id_utilisateur: 99, statut: 'traitee', note_interne: 'Never send this',
    };
    await formationService.preinscrire(3, applicant, 'jwt');
    expect(client).toHaveBeenLastCalledWith('/formations/3/preinscriptions', {
      method: 'POST', headers: { Authorization: 'Bearer jwt' },
      body: JSON.stringify({ nom: 'Dupont', prenom: 'Alex', email: 'alex@example.com', telephone: '', message: '' }),
    });
    await formationService.preinscrire(3, { nom: 'Test', prenom: 'Alex', email: 'a@example.com' }, 'jwt');
    expect(JSON.parse(client.mock.calls.at(-1)![1]!.body as string)).toEqual({ nom: 'Test', prenom: 'Alex', email: 'a@example.com' });
  });

  it('loads admin preinscriptions with optional formation and status filters', async () => {
    await formationService.getPreinscriptions('jwt');
    expect(client).toHaveBeenLastCalledWith('/formations/preinscriptions', { headers: { Authorization: 'Bearer jwt' } });
    await formationService.getPreinscriptions('jwt', { formation_id: 3 });
    expect(client).toHaveBeenLastCalledWith('/formations/preinscriptions?formation_id=3', { headers: { Authorization: 'Bearer jwt' } });
    await formationService.getPreinscriptions('jwt', { statut: 'en_cours', formation_id: 3 });
    expect(client).toHaveBeenLastCalledWith('/formations/preinscriptions?formation_id=3&statut=en_cours', { headers: { Authorization: 'Bearer jwt' } });
    await formationService.getPreinscriptions('jwt', { statut: 'traitee' });
    expect(client).toHaveBeenLastCalledWith('/formations/preinscriptions?statut=traitee', { headers: { Authorization: 'Bearer jwt' } });
  });

  it('PATCHes status, note or both without manufacturing missing fields', async () => {
    for (const changes of [{ statut: 'en_cours' as const }, { note_interne: 'Contacté' }, { note_interne: null }, { statut: 'traitee' as const, note_interne: 'Terminé' }]) {
      client.mockResolvedValueOnce({ data: { id_preinscription: 4, ...changes } });
      await expect(formationService.updatePreinscription(4, changes, 'jwt')).resolves.toEqual({ id_preinscription: 4, ...changes });
      expect(client).toHaveBeenLastCalledWith('/formations/preinscriptions/4', {
        method: 'PATCH', headers: { Authorization: 'Bearer jwt' }, body: JSON.stringify(changes),
      });
    }
  });

  it('reads and withdraws the current account request using only the formation ID and bearer token', async () => {
    client.mockResolvedValueOnce({ success: true, data: null });
    await expect(formationService.getMyPreinscription(3, 'jwt')).resolves.toBeNull();
    expect(client).toHaveBeenLastCalledWith('/formations/3/ma-preinscription', { headers: { Authorization: 'Bearer jwt' } });
    const withdrawn = { id_preinscription: 7, statut: 'retiree' };
    client.mockResolvedValueOnce({ success: true, data: withdrawn });
    await expect(formationService.withdrawPreinscription(3, 'jwt')).resolves.toEqual(withdrawn);
    expect(client).toHaveBeenLastCalledWith('/formations/3/ma-preinscription', { method: 'DELETE', headers: { Authorization: 'Bearer jwt' } });
  });

  it.each(['refusee', 'retiree'] as const)('passes the %s administration filter to the API', async (statut) => {
    await formationService.getPreinscriptions('jwt', { statut });
    expect(client).toHaveBeenLastCalledWith(`/formations/preinscriptions?statut=${statut}`, { headers: { Authorization: 'Bearer jwt' } });
  });
});
