import { useCallback, useEffect, useState } from 'react';
import { offerService } from '../services/offerService';
import type { CreateOfferDTO, Offer, UpdateOfferDTO } from '../types/offer';

export function useOffers() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOffers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await offerService.getAll();
      setOffers(data);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Impossible de charger les offres d'emploi";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const addOffer = useCallback(async (dto: CreateOfferDTO, token: string) => {
    try {
      setError(null);
      const created = await offerService.create(dto, token);
      setOffers((prev) => [created, ...prev]);
      return created;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Impossible de créer l'offre d'emploi";
      setError(msg);
      throw err;
    }
  }, []);

  const editOffer = useCallback(async (id: number, dto: UpdateOfferDTO, token: string) => {
    try {
      setError(null);
      const updated = await offerService.update(id, dto, token);
      setOffers((prev) => prev.map((offer) => (offer.id_offre === id ? updated : offer)));
      return updated;
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Impossible de modifier l'offre d'emploi";
      setError(msg);
      throw err;
    }
  }, []);

  const removeOffer = useCallback(async (id: number, token: string) => {
    try {
      setError(null);
      await offerService.delete(id, token);
      setOffers((prev) => prev.filter((offer) => offer.id_offre !== id));
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Impossible de supprimer l'offre d'emploi";
      setError(msg);
      throw err;
    }
  }, []);

  useEffect(() => {
    void fetchOffers();
  }, [fetchOffers]);

  return {
    offers,
    loading,
    error,
    refresh: fetchOffers,
    addOffer,
    editOffer,
    removeOffer,
  };
}
