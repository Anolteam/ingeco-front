import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SegmentedControl,
  SelectField,
  TextField,
  TextareaField,
} from '../ui';
import type { TypeDemarche } from '../../types/demarche';

type FormationDomain = 'ALL' | 'numerique' | 'logistique' | 'soft_skills' | 'fle';

const FORMATIONS = [
  {
    id: 1,
    title: 'Médiation numérique et outils collaboratifs',
    domain: 'numerique' as const,
    duration: '6 semaines',
    funding: 'Prise en charge Région Île-de-France',
    summary: 'Maîtriser la bureautique, les démarches en ligne et l’accueil numérique.',
  },
  {
    id: 2,
    title: 'Préparation CAP Logistique & CACES',
    domain: 'logistique' as const,
    duration: '8 semaines',
    funding: 'Financement France Travail / CPF',
    summary: 'Conduite de chariots, préparation de commandes et sécurité en entrepôt.',
  },
  {
    id: 3,
    title: 'Ateliers Soft Skills & posture professionnelle',
    domain: 'soft_skills' as const,
    duration: '2 semaines',
    funding: 'Accès gratuit (public 93)',
    summary: 'Communication en équipe, prise de parole et préparation aux entretiens.',
  },
  {
    id: 4,
    title: 'Français Langue Étrangère (FLE) professionnel',
    domain: 'fle' as const,
    duration: '10 semaines',
    funding: 'Financement État / Département 93',
    summary: 'Vocabulaire du quotidien et du travail pour gagner en autonomie.',
  },
];

export interface ServiceViewProps {
  onSubmitDemarche: (
    type: TypeDemarche,
    labelLocal: string,
    referenceId?: number,
  ) => Promise<void>;
}

export function FormationView({ onSubmitDemarche }: ServiceViewProps) {
  const [domain, setDomain] = useState<FormationDomain>('ALL');
  const [selectedTitle, setSelectedTitle] = useState(FORMATIONS[0].title);
  const [commune, setCommune] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const filtered = useMemo(
    () => (domain === 'ALL' ? FORMATIONS : FORMATIONS.filter((f) => f.domain === domain)),
    [domain],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmitDemarche(
        'preinscription_formation',
        `Préinscription : ${selectedTitle} (${commune.trim() || '93'})`,
      );
      setConfirmation(
        `Votre demande de préinscription pour « ${selectedTitle} » a bien été transmise à l'équipe pédagogique.`,
      );
      setCommune('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="typo-h2 text-ink">Formation · Potentiel Réussite</h2>
        <p className="typo-body-small text-ink-muted">
          Parcours courts, remise à niveau, compétences douces et français professionnel en
          Seine-Saint-Denis.
        </p>
      </div>

      <SegmentedControl
        ariaLabel="Filtrer les formations par domaine"
        value={domain}
        onChange={setDomain}
        options={[
          { value: 'ALL', label: 'Toutes' },
          { value: 'numerique', label: 'Numérique' },
          { value: 'logistique', label: 'Logistique' },
          { value: 'soft_skills', label: 'Soft skills' },
          { value: 'fle', label: 'FLE' },
        ]}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filtered.map((item) => (
          <Card key={item.id} surface="200" padding="md">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="brand">{item.duration}</Badge>
                <Badge tone="success">{item.funding}</Badge>
              </div>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{item.summary}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedTitle(item.title)}
              >
                Choisir cette formation
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card surface="100" padding="lg">
        <CardHeader>
          <CardTitle>Préinscription et contact pédagogique</CardTitle>
          <CardDescription>
            Une conseillère ou un conseiller vous recontacte pour valider les prérequis et le
            financement.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {confirmation && (
            <AlertBanner tone="success" className="mb-4" onDismiss={() => setConfirmation(null)}>
              {confirmation}
            </AlertBanner>
          )}
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <SelectField
              id="form-select-formation"
              label="Formation souhaitée"
              value={selectedTitle}
              onChange={(e) => setSelectedTitle(e.target.value)}
              options={FORMATIONS.map((f) => ({ value: f.title, label: f.title }))}
            />
            <TextField
              id="form-commune"
              label="Votre commune (93)"
              required
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              placeholder="Ex. Bobigny, Saint-Denis, Bondy"
            />
            <TextareaField
              id="form-note"
              label="Vos disponibilités ou questions"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Indiquez vos créneaux préférés"
            />
            <Button type="submit" variant="cta" loading={submitting}>
              Envoyer ma demande de préinscription
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
