import type { Evenement } from '../../types/agenda';
import { formatEventSchedule, hasStarted, isFinished } from './calendar-utils';
import {
  FORMAT_LABELS,
  PRIMARY_BUTTON_CLASS,
  PUBLIC_LABELS,
  SECONDARY_BUTTON_CLASS,
  TYPE_EVENEMENT_META,
} from './labels';

export interface EventCardProps {
  evenement: Evenement;
  isAuthenticated: boolean;
  isRegistered: boolean;
  pending?: boolean;
  canDelete?: boolean;
  now?: Date;
  onRegister: (id: number) => void;
  onCancel: (id: number) => void;
  onLoginRequest: () => void;
  onDelete?: (id: number) => void;
}

export function EventCard({
  evenement,
  isAuthenticated,
  isRegistered,
  pending = false,
  canDelete = false,
  now,
  onRegister,
  onCancel,
  onLoginRequest,
  onDelete,
}: EventCardProps) {
  const meta = TYPE_EVENEMENT_META[evenement.type_evenement];
  const headingId = `evenement-${evenement.id_evenement}-titre`;
  const finished = isFinished(evenement, now);
  const started = hasStarted(evenement, now);

  const renderAction = () => {
    if (finished) {
      return <p className="text-sm font-medium text-slate-600">Événement terminé.</p>;
    }
    if (isRegistered) {
      return (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <p className="text-sm font-semibold text-emerald-800" role="status">
            <span aria-hidden="true">✅ </span>Vous êtes inscrit(e).
          </p>
          {!started && (
            <button
              type="button"
              disabled={pending}
              onClick={() => onCancel(evenement.id_evenement)}
              aria-label={`Annuler mon inscription à ${evenement.titre}`}
              className={SECONDARY_BUTTON_CLASS}
            >
              Annuler mon inscription
            </button>
          )}
        </div>
      );
    }
    if (started) {
      return <p className="text-sm font-medium text-slate-600">L&apos;événement a commencé.</p>;
    }
    if (evenement.complet) {
      return <p className="text-sm font-semibold text-rose-800">Complet : plus de place.</p>;
    }
    if (!isAuthenticated) {
      return (
        <button type="button" onClick={onLoginRequest} className={SECONDARY_BUTTON_CLASS}>
          Se connecter pour s&apos;inscrire
        </button>
      );
    }
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => onRegister(evenement.id_evenement)}
        aria-label={`Je m'inscris à ${evenement.titre}`}
        className={PRIMARY_BUTTON_CLASS}
      >
        {pending ? 'Inscription…' : "Je m'inscris"}
      </button>
    );
  };

  return (
    <article
      data-slot="agenda-event-card"
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${meta.badge}`}
        >
          <span aria-hidden="true">{meta.icon}</span>
          {meta.label}
        </span>
        <span className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-800">
          {FORMAT_LABELS[evenement.format_evenement]}
        </span>
        <span className="text-xs text-slate-700">Pour : {PUBLIC_LABELS[evenement.public_cible]}</span>
      </div>

      <h4 id={headingId} className="text-lg font-bold text-slate-900">
        {evenement.titre}
      </h4>

      <dl className="grid grid-cols-1 gap-2 text-sm text-slate-800">
        <div className="flex gap-2">
          <dt>
            <span aria-hidden="true">🗓️</span>
            <span className="sr-only">Date</span>
          </dt>
          <dd className="first-letter:uppercase">{formatEventSchedule(evenement)}</dd>
        </div>
        <div className="flex gap-2">
          <dt>
            <span aria-hidden="true">📍</span>
            <span className="sr-only">Lieu</span>
          </dt>
          <dd>{evenement.lieu}</dd>
        </div>
        {evenement.informations_acces && (
          <div className="flex gap-2">
            <dt>
              <span aria-hidden="true">🚇</span>
              <span className="sr-only">Accès</span>
            </dt>
            <dd>{evenement.informations_acces}</dd>
          </div>
        )}
        {evenement.intervenants.length > 0 && (
          <div className="flex gap-2">
            <dt>
              <span aria-hidden="true">🎤</span>
              <span className="sr-only">Intervenants</span>
            </dt>
            <dd>{evenement.intervenants.join(', ')}</dd>
          </div>
        )}
        <div className="flex gap-2">
          <dt>
            <span aria-hidden="true">🎟️</span>
            <span className="sr-only">Places</span>
          </dt>
          <dd>
            {evenement.complet
              ? 'Complet'
              : `${evenement.places_restantes} place${evenement.places_restantes > 1 ? 's' : ''} disponible${evenement.places_restantes > 1 ? 's' : ''}`}
          </dd>
        </div>
      </dl>

      {evenement.description && (
        <p className="text-sm leading-relaxed text-slate-700">{evenement.description}</p>
      )}

      <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        {renderAction()}
        {canDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(evenement.id_evenement)}
            aria-label={`Supprimer ${evenement.titre}`}
            className="text-sm font-semibold text-rose-800 underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            Supprimer
          </button>
        )}
      </div>
    </article>
  );
}
