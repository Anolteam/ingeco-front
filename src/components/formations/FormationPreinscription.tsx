import { useCallback, useEffect, useRef, useState } from 'react';
import { formationService } from '../../services/formationService';
import { ApiClientError } from '../../services/apiClient';
import { formationErrorMessage } from '../../services/formationErrors';
import type { UserRead } from '../../types/auth';
import type { Preinscription, PreinscriptionInput } from '../../types/formation';
import { buttonClass, secondaryClass, PreinscriptionForm } from './FormationForms';

export function FormationPreinscription({ formationId, user, token, disabled, onLogin }: {
  formationId: number; user: UserRead; token: string; disabled: boolean; onLogin: () => void;
}) {
  const [request, setRequest] = useState<Preinscription | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<'submit' | 'withdraw' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loginRequired, setLoginRequired] = useState(false);
  const active = useRef(true);
  const version = useRef(0);
  const inFlight = useRef(false);
  const busy = disabled || loading || action !== null;

  const reportError = useCallback((err: unknown) => {
    setError(formationErrorMessage(err));
    setLoginRequired(err instanceof ApiClientError && err.status === 401);
  }, []);

  const load = useCallback(async () => {
    const generation = ++version.current;
    const isCurrent = () => active.current && generation === version.current;
    setLoading(true);
    setLoaded(false);
    try {
      const data = await formationService.getMyPreinscription(formationId, token);
      if (isCurrent()) {
        setRequest(data);
        setLoaded(true);
        setLoginRequired(false);
      }
    } catch (err) {
      if (isCurrent()) reportError(err);
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [formationId, token, reportError]);

  useEffect(() => {
    active.current = true;
    void load();
    return () => { active.current = false; version.current++; };
  }, [load]);

  const mutate = async (kind: 'submit' | 'withdraw', data?: PreinscriptionInput) => {
    if (busy || inFlight.current) return;
    if (kind === 'withdraw' && !window.confirm('Voulez-vous vraiment retirer votre demande de préinscription ?')) return;
    inFlight.current = true;
    const generation = ++version.current;
    setAction(kind);
    setError(null);
    setSuccess(null);
    setLoginRequired(false);
    try {
      const updated = kind === 'submit'
        ? await formationService.preinscrire(formationId, data!, token)
        : await formationService.withdrawPreinscription(formationId, token);
      if (active.current && generation === version.current) {
        setRequest(updated);
        setLoaded(true);
        setSuccess(kind === 'withdraw' ? 'Votre demande a été retirée.'
          : 'Votre demande de préinscription a bien été envoyée. Elle ne confirme pas votre admission.');
      }
    } catch (err) {
      if (active.current && generation === version.current) {
        if (err instanceof ApiClientError && err.status === 409) {
          setError(kind === 'withdraw'
            ? 'Votre demande ne peut plus être retirée. Son état a été actualisé.'
            : 'Vous avez déjà envoyé une demande pour cette formation.');
          await load();
        } else reportError(err);
      }
    } finally {
      inFlight.current = false;
      if (active.current) setAction(null);
    }
  };

  const canSubmit = request === null || request.statut === 'retiree';
  const canWithdraw = request?.statut === 'nouvelle' || request?.statut === 'en_cours';

  return (
    <div className="space-y-4 border-t border-slate-200 pt-5">
      {loading && <p role="status">Chargement de votre demande…</p>}
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-800">{error}</p>}
      {success && <p role="status" className="rounded-lg border border-teal-200 bg-teal-50 p-4 text-teal-800">{success}</p>}
      {loginRequired ? (
        <button type="button" className={buttonClass} disabled={busy} onClick={onLogin}>Se reconnecter</button>
      ) : !loaded && !loading ? (
        <button type="button" className={secondaryClass} disabled={busy} onClick={() => {
          setError(null); void load();
        }}>Réessayer le chargement de ma demande</button>
      ) : loaded && !loading && <>
        {request && <p className="font-semibold text-teal-800">{canWithdraw ? 'Demande déjà envoyée'
          : request.statut === 'retiree' ? 'Demande retirée'
            : request.statut === 'refusee' ? 'Demande refusée' : 'Demande traitée'}</p>}
        {request?.statut === 'traitee' && <p className="text-slate-600">Une demande traitée ne signifie pas une admission confirmée.</p>}
        {canWithdraw && <button type="button" className={secondaryClass} disabled={busy}
          onClick={() => void mutate('withdraw')}>{action === 'withdraw' ? 'Retrait…' : 'Retirer ma demande'}</button>}
        {canSubmit && <PreinscriptionForm key={request?.id_preinscription ?? 'new'} user={user} busy={busy}
          onSubmit={(data) => mutate('submit', data)} />}
      </>}
    </div>
  );
}
