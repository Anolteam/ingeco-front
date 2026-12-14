import { useCallback, useEffect, useRef, useState } from 'react';
import { mobiliteService } from '../services/mobiliteService';
import type { UserRead } from '../types/auth';
import type {
  BonTransport,
  ChauffeurMobiliteProfil,
  ChauffeurMobiliteProfilUpdateDTO,
  CreateBonTransportDTO,
  CreateTrajetDTO,
  Itineraire,
  StatutActiviteChauffeur,
  TrajetReservation,
} from '../types/mobilite';

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

function replaceTrajet(list: TrajetReservation[], updated: TrajetReservation): TrajetReservation[] {
  return list.map((item) => (item.id_trajet === updated.id_trajet ? updated : item));
}

export function useMobiliteTransport(token: string | null, user: UserRead | null) {
  const [bons, setBons] = useState<BonTransport[]>([]);
  const [trajets, setTrajets] = useState<TrajetReservation[]>([]);
  const [chauffeurProfil, setChauffeurProfil] = useState<ChauffeurMobiliteProfil | null>(null);
  const [courses, setCourses] = useState<TrajetReservation[]>([]);
  const [adminTrajets, setAdminTrajets] = useState<TrajetReservation[]>([]);
  const [previewedRoute, setPreviewedRoute] = useState<Itineraire | null>(null);
  const [resolvingRouteId, setResolvingRouteId] = useState<number | null>(null);
  const attemptedRouteIdsRef = useRef<Set<number>>(new Set());
  const [loading, setLoading] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canDrive = user?.type_profil === 'chauffeur' || user?.type_profil === 'admin';
  const isAdmin = user?.type_profil === 'admin';

  const syncTrajetEverywhere = useCallback((updated: TrajetReservation) => {
    setTrajets((prev) => replaceTrajet(prev, updated));
    setCourses((prev) => replaceTrajet(prev, updated));
    setAdminTrajets((prev) => replaceTrajet(prev, updated));
  }, []);

  const refresh = useCallback(async () => {
    if (!token) {
      setBons([]);
      setTrajets([]);
      setChauffeurProfil(null);
      setCourses([]);
      setAdminTrajets([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const [userBons, userTrajets] = await Promise.all([
        mobiliteService.getMyBons(token),
        mobiliteService.getMyTrajets(token),
      ]);
      setBons(userBons);
      setTrajets(userTrajets);

      if (canDrive) {
        const [profil, driverCourses] = await Promise.all([
          mobiliteService.getChauffeurProfil(token),
          mobiliteService.getChauffeurCourses(token),
        ]);
        setChauffeurProfil(profil);
        setCourses(driverCourses);
      } else {
        setChauffeurProfil(null);
        setCourses([]);
      }

      if (isAdmin) {
        const allRides = await mobiliteService.getAdminTrajets(token);
        setAdminTrajets(allRides);
      } else {
        setAdminTrajets([]);
      }
    } catch (err: unknown) {
      setError(errorMessage(err, 'Impossible de charger les trajets solidaires'));
    } finally {
      setLoading(false);
    }
  }, [token, canDrive, isAdmin]);

  const resolveCourseRoute = useCallback(
    async (course: TrajetReservation): Promise<Itineraire | undefined> => {
      if (!token) return undefined;
      if (attemptedRouteIdsRef.current.has(course.id_trajet)) {
        return course.itineraire;
      }
      attemptedRouteIdsRef.current.add(course.id_trajet);
      try {
        setResolvingRouteId(course.id_trajet);
        const resolved = await mobiliteService.getTrajetItineraire(course, token);
        syncTrajetEverywhere({ ...course, itineraire: resolved });
        return resolved;
      } catch {
        return course.itineraire;
      } finally {
        setResolvingRouteId((prev) => (prev === course.id_trajet ? null : prev));
      }
    },
    [token, syncTrajetEverywhere],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const previewRoute = useCallback(
    async (adresseDepart: string, adresseArrivee: string): Promise<Itineraire> => {
      try {
        setPendingAction(true);
        setError(null);
        const route = await mobiliteService.calculateRoute(adresseDepart, adresseArrivee);
        setPreviewedRoute(route);
        return route;
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible de calculer l'itinéraire"));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [],
  );

  const bookTrajet = useCallback(
    async (dto: CreateTrajetDTO): Promise<TrajetReservation | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        setSuccessMessage(null);
        const created = await mobiliteService.createTrajet(dto, token);
        setTrajets((prev) => [created, ...prev]);
        if (canDrive) {
          setCourses((prev) => [...prev, created]);
        }
        if (isAdmin) {
          setAdminTrajets((prev) => [created, ...prev]);
        }
        setPreviewedRoute(created.itineraire);
        setBons(await mobiliteService.getMyBons(token));
        setSuccessMessage('Votre réservation de trajet solidaire est enregistrée.');
        return created;
      } catch (err: unknown) {
        setError(errorMessage(err, 'Impossible de réserver le trajet'));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token, canDrive, isAdmin],
  );

  const cancelTrajet = useCallback(
    async (idTrajet: number): Promise<TrajetReservation | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const updated = await mobiliteService.cancelTrajet(idTrajet, token);
        syncTrajetEverywhere(updated);
        setBons(await mobiliteService.getMyBons(token));
        setSuccessMessage('Votre réservation a été annulée.');
        return updated;
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible d'annuler le trajet"));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token, syncTrajetEverywhere],
  );

  const rateTrajet = useCallback(
    async (idTrajet: number, note: number): Promise<TrajetReservation | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const updated = await mobiliteService.rateTrajet(idTrajet, note, token);
        syncTrajetEverywhere(updated);
        setSuccessMessage('Merci pour votre évaluation !');
        return updated;
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible d'enregistrer la note"));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token, syncTrajetEverywhere],
  );

  const issueBon = useCallback(
    async (dto: CreateBonTransportDTO): Promise<BonTransport | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const created = await mobiliteService.createBon(dto, token);
        if (user && created.id_usager === user.id_utilisateur) {
          setBons((prev) => [created, ...prev]);
        }
        setSuccessMessage(`Bon transport ${created.code_bon} attribué.`);
        return created;
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible d'attribuer le bon transport"));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token, user],
  );

  const saveChauffeurProfil = useCallback(
    async (
      dto: ChauffeurMobiliteProfilUpdateDTO,
    ): Promise<ChauffeurMobiliteProfil | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const saved = await mobiliteService.updateChauffeurProfil(dto, token);
        setChauffeurProfil(saved);
        setSuccessMessage('Profil chauffeur et véhicule enregistrés.');
        return saved;
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible d'enregistrer le profil chauffeur"));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token],
  );

  const toggleDisponibilite = useCallback(
    async (statut: StatutActiviteChauffeur): Promise<ChauffeurMobiliteProfil | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const updated = await mobiliteService.setDisponibilite(statut, token);
        setChauffeurProfil(updated);
        setSuccessMessage(
          statut === 'disponible'
            ? 'Vous êtes maintenant en service.'
            : 'Vous êtes passé hors service.',
        );
        return updated;
      } catch (err: unknown) {
        setError(errorMessage(err, 'Impossible de modifier la disponibilité'));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token],
  );

  const applyCourseUpdate = useCallback(
    async (
      action: () => Promise<TrajetReservation>,
      message: string,
      fallback: string,
    ): Promise<TrajetReservation | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const updated = await action();
        syncTrajetEverywhere(updated);
        setSuccessMessage(message);
        return updated;
      } catch (err: unknown) {
        setError(errorMessage(err, fallback));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token, syncTrajetEverywhere],
  );

  const acceptCourse = useCallback(
    (idTrajet: number) =>
      applyCourseUpdate(
        () => mobiliteService.acceptCourse(idTrajet, token ?? ''),
        'Course acceptée ! Le client a été notifié.',
        "Impossible d'accepter la course",
      ),
    [applyCourseUpdate, token],
  );

  const refuseCourse = useCallback(
    async (idTrajet: number) => {
      if (!token) return;
      try {
        setPendingAction(true);
        setError(null);
        await mobiliteService.refuseCourse(idTrajet, token);
        setCourses((prev) => prev.filter((c) => c.id_trajet !== idTrajet));
        setSuccessMessage('Demande écartée.');
      } catch (err: unknown) {
        setError(errorMessage(err, 'Impossible de refuser la course'));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token],
  );

  const startCourse = useCallback(
    (idTrajet: number) =>
      applyCourseUpdate(
        () => mobiliteService.startCourse(idTrajet, token ?? ''),
        'Course démarrée.',
        'Impossible de démarrer la course',
      ),
    [applyCourseUpdate, token],
  );

  const finishCourse = useCallback(
    (idTrajet: number) =>
      applyCourseUpdate(
        () => mobiliteService.finishCourse(idTrajet, token ?? ''),
        'Course terminée.',
        'Impossible de terminer la course',
      ),
    [applyCourseUpdate, token],
  );

  const clearFeedback = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  return {
    bons,
    trajets,
    chauffeurProfil,
    courses,
    adminTrajets,
    previewedRoute,
    resolvingRouteId,
    loading,
    pendingAction,
    error,
    successMessage,
    previewRoute,
    resolveCourseRoute,
    bookTrajet,
    cancelTrajet,
    rateTrajet,
    issueBon,
    saveChauffeurProfil,
    toggleDisponibilite,
    acceptCourse,
    refuseCourse,
    startCourse,
    finishCourse,
    refresh,
    clearFeedback,
  };
}
