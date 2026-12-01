import { useMemo, useState, type FormEvent } from 'react';
import type { UserRead } from '../../types/auth';
import type { Actualite, CategorieActualite, CreateActualiteDTO } from '../../types/agenda';
import { parseLocalDateTime } from './calendar-utils';
import {
  CATEGORIE_ACTUALITE_META,
  CATEGORIE_ACTUALITE_OPTIONS,
  INPUT_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  chipClass,
} from './labels';

const EXCERPT_LENGTH = 180;

export interface NewsFeedProps {
  actualites: Actualite[];
  loading: boolean;
  currentUser: UserRead | null;
  onCreate: (dto: CreateActualiteDTO) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

function NewsForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (dto: CreateActualiteDTO) => Promise<void>;
  onCancel: () => void;
}) {
  const [titre, setTitre] = useState('');
  const [contenu, setContenu] = useState('');
  const [categorie, setCategorie] = useState<CategorieActualite>('article');
  const [source, setSource] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        titre: titre.trim(),
        contenu: contenu.trim(),
        categorie,
        source: source.trim() || null,
      });
      setTitre('');
      setContenu('');
      setSource('');
    } catch {
      // The error banner is handled by the news hook.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      data-slot="agenda-news-form"
      aria-label="Publier une actualité"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 sm:p-5"
    >
      <div className="sm:col-span-2">
        <label htmlFor="actu-titre" className="mb-1 block text-sm font-medium text-slate-800">
          Titre de l&apos;actualité
        </label>
        <input
          id="actu-titre"
          required
          maxLength={200}
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <label htmlFor="actu-categorie" className="mb-1 block text-sm font-medium text-slate-800">
          Catégorie
        </label>
        <select
          id="actu-categorie"
          value={categorie}
          onChange={(e) => setCategorie(e.target.value as CategorieActualite)}
          className={INPUT_CLASS}
        >
          {CATEGORIE_ACTUALITE_OPTIONS.map((item) => (
            <option key={item} value={item}>
              {CATEGORIE_ACTUALITE_META[item].label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="actu-source" className="mb-1 block text-sm font-medium text-slate-800">
          Source (partenaire)
        </label>
        <input
          id="actu-source"
          maxLength={150}
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="actu-contenu" className="mb-1 block text-sm font-medium text-slate-800">
          Texte (phrases courtes)
        </label>
        <textarea
          id="actu-contenu"
          required
          rows={4}
          maxLength={10000}
          value={contenu}
          onChange={(e) => setContenu(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className={SECONDARY_BUTTON_CLASS}>
          Annuler
        </button>
        <button type="submit" disabled={submitting} className={PRIMARY_BUTTON_CLASS}>
          {submitting ? 'Publication…' : "Publier l'actualité"}
        </button>
      </div>
    </form>
  );
}

export function NewsFeed({ actualites, loading, currentUser, onCreate, onDelete }: NewsFeedProps) {
  const [categorie, setCategorie] = useState<CategorieActualite | 'ALL'>('ALL');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [showForm, setShowForm] = useState(false);
  const canPublish =
    currentUser?.type_profil === 'admin' || currentUser?.type_profil === 'partenaire';

  const visible = useMemo(
    () => actualites.filter((item) => categorie === 'ALL' || item.categorie === categorie),
    [actualites, categorie],
  );

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

  return (
    <section
      data-slot="agenda-news"
      aria-labelledby="agenda-news-heading"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 id="agenda-news-heading" className="text-xl font-bold text-slate-900">
          Actualités du territoire
        </h3>
        {canPublish && !showForm && (
          <button type="button" onClick={() => setShowForm(true)} className={PRIMARY_BUTTON_CLASS}>
            Publier une actualité
          </button>
        )}
      </div>

      {showForm && (
        <NewsForm
          onSubmit={async (dto) => {
            await onCreate(dto);
            setShowForm(false);
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div role="group" aria-label="Filtrer les actualités" className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={categorie === 'ALL'}
          onClick={() => setCategorie('ALL')}
          className={chipClass(categorie === 'ALL')}
        >
          Toutes
        </button>
        {CATEGORIE_ACTUALITE_OPTIONS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={categorie === item}
            onClick={() => setCategorie(item)}
            className={chipClass(categorie === item)}
          >
            <span aria-hidden="true">{CATEGORIE_ACTUALITE_META[item].icon}</span>
            {CATEGORIE_ACTUALITE_META[item].label}
          </button>
        ))}
      </div>

      {loading ? (
        <p role="status" className="text-sm text-slate-700">
          Chargement des actualités…
        </p>
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-700">
          Aucune actualité pour le moment.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((item) => {
            const meta = CATEGORIE_ACTUALITE_META[item.categorie];
            const isOpen = expanded.has(item.id_actualite);
            const isLong = item.contenu.length > EXCERPT_LENGTH;
            const text =
              isOpen || !isLong ? item.contenu : `${item.contenu.slice(0, EXCERPT_LENGTH).trimEnd()}…`;
            const canDelete =
              currentUser?.type_profil === 'admin' ||
              (canPublish && item.created_by === currentUser?.id_utilisateur);
            const published = parseLocalDateTime(item.date_publication);
            return (
              <li key={item.id_actualite}>
                <article
                  data-slot="agenda-news-card"
                  aria-labelledby={`actualite-${item.id_actualite}`}
                  className="flex h-full flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                >
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt=""
                      loading="lazy"
                      className="h-36 w-full rounded-xl object-cover"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${meta.badge}`}
                    >
                      <span aria-hidden="true">{meta.icon}</span>
                      {meta.label}
                    </span>
                    <time dateTime={item.date_publication} className="text-slate-700">
                      {published.toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </time>
                    {item.source && <span className="text-slate-700">· {item.source}</span>}
                  </div>
                  <h4 id={`actualite-${item.id_actualite}`} className="text-lg font-bold text-slate-900">
                    {item.titre}
                  </h4>
                  <p className="text-sm leading-relaxed text-slate-700">{text}</p>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    {isLong ? (
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggle(item.id_actualite)}
                        className="text-sm font-semibold text-brand-700 underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        {isOpen ? 'Réduire' : 'Lire la suite'}
                      </button>
                    ) : (
                      <span />
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void onDelete(item.id_actualite)}
                        aria-label={`Supprimer l'actualité ${item.titre}`}
                        className="text-sm font-semibold text-rose-800 underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
