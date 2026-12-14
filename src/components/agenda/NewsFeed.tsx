import { useMemo, useState, type FormEvent } from 'react';
import { Newspaper, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  SegmentedControl,
  SelectField,
  TextField,
  TextareaField,
} from '../ui';
import type { Actualite, CategorieActualite, CreateActualiteDTO } from '../../types/agenda';
import type { UserRead } from '../../types/auth';
import { CATEGORIE_ACTUALITE_META, CATEGORIE_ACTUALITE_OPTIONS } from './labels';

export interface NewsFeedProps {
  actualites: Actualite[];
  loading: boolean;
  canPublish: boolean;
  user: UserRead | null;
  onAddActualite: (dto: CreateActualiteDTO) => Promise<void>;
  onDeleteActualite: (id: number) => Promise<void>;
}

export function NewsFeed({
  actualites,
  loading,
  canPublish,
  user,
  onAddActualite,
  onDeleteActualite,
}: NewsFeedProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategorieActualite | 'ALL'>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [titre, setTitre] = useState('');
  const [categorie, setCategorie] = useState<CategorieActualite>('article');
  const [source, setSource] = useState('');
  const [contenu, setContenu] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(
    () =>
      categoryFilter === 'ALL'
        ? actualites
        : actualites.filter((item) => item.categorie === categoryFilter),
    [actualites, categoryFilter],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onAddActualite({
        titre: titre.trim(),
        categorie,
        source: source.trim() || null,
        contenu: contenu.trim(),
      });
      setTitre('');
      setSource('');
      setContenu('');
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="typo-h2 text-ink">Actualités du territoire</h3>
          <p className="typo-body-small text-ink-muted">
            Nouveautés des partenaires, alertes recrutement et informations locales.
          </p>
        </div>

        {canPublish && (
          <Button variant="cta" size="sm" onClick={() => setShowForm((prev) => !prev)}>
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            {showForm ? 'Fermer' : 'Publier une actualité'}
          </Button>
        )}
      </div>

      {showForm && (
        <Card surface="100" padding="lg">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <TextField
              id="news-titre"
              label="Titre de l'actualité"
              required
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                id="news-cat"
                label="Catégorie"
                value={categorie}
                onChange={(e) => setCategorie(e.target.value as CategorieActualite)}
                options={CATEGORIE_ACTUALITE_OPTIONS.map((opt) => ({
                  value: opt,
                  label: CATEGORIE_ACTUALITE_META[opt].label,
                }))}
              />
              <TextField
                id="news-source"
                label="Partenaire ou source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              />
            </div>
            <TextareaField
              id="news-contenu"
              label="Contenu"
              required
              rows={3}
              value={contenu}
              onChange={(e) => setContenu(e.target.value)}
            />
            <Button type="submit" variant="cta" loading={submitting}>
              Publier l&apos;actualité
            </Button>
          </form>
        </Card>
      )}

      <SegmentedControl
        ariaLabel="Filtrer les actualités par catégorie"
        value={categoryFilter}
        onChange={setCategoryFilter}
        options={[
          { value: 'ALL', label: 'Toutes' },
          ...CATEGORIE_ACTUALITE_OPTIONS.map((opt) => ({
            value: opt,
            label: CATEGORIE_ACTUALITE_META[opt].label,
            icon: CATEGORIE_ACTUALITE_META[opt].icon,
          })),
        ]}
      />

      {loading ? (
        <p role="status" className="typo-body-small text-ink-muted">
          Chargement des actualités…
        </p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="Aucune actualité dans cette catégorie"
          description="Revenez sur Toutes pour consulter l'ensemble des brèves du territoire."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((item) => {
            const meta = CATEGORIE_ACTUALITE_META[item.categorie];
            const Icon = meta.icon;
            const canDelete =
              user?.type_profil === 'admin' ||
              (user?.type_profil === 'partenaire' && item.created_by === user.id_utilisateur);

            return (
              <Card
                key={item.id_actualite}
                as="article"
                data-slot="agenda-news-card"
                surface="100"
                padding="md"
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={meta.tone}>
                      <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
                      {meta.label}
                    </Badge>
                    <span className="text-xs tabular-nums text-ink-muted">
                      {item.date_publication.slice(0, 10)}
                    </span>
                  </div>
                  <CardTitle className="pt-1">{item.titre}</CardTitle>
                  {item.source && <CardDescription>{item.source}</CardDescription>}
                </CardHeader>
                <CardContent>
                  <p className="typo-body-small text-ink">{item.contenu}</p>
                </CardContent>
                {canDelete && (
                  <CardFooter className="border-t border-border pt-3">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void onDeleteActualite(item.id_actualite)}
                    >
                      <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      Supprimer
                    </Button>
                  </CardFooter>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
