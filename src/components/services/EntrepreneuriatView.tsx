import { useState, type FormEvent } from 'react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SelectField,
  TextField,
  TextareaField,
} from '../ui';
import { useProjects } from '../../hooks/useProjects';
import type { ServiceViewProps } from './FormationView';

const PARTNER_NETWORKS = [
  {
    name: 'Adie Seine-Saint-Denis',
    focus: 'Microcrédit jusqu’à 12 000 € et accompagnement pour démarrer sans apport bancaire.',
  },
  {
    name: 'BGE Parif / 93',
    focus: 'Validation de modèle économique, étude de marché et suivi post-création.',
  },
  {
    name: 'Réseau Entreprendre 93',
    focus: 'Mentorat par des dirigeant·e·s locaux et prêts d’honneur.',
  },
];

export function EntrepreneuriatView({ onSubmitDemarche }: ServiceViewProps) {
  const { projects } = useProjects();
  const [stade, setStade] = useState('Idée à structurer');
  const [secteur, setSecteur] = useState('');
  const [besoin, setBesoin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmitDemarche(
        'orientation_projet',
        `Diagnostic projet (${stade}) : ${secteur.trim()}`,
      );
      setConfirmation(
        'Votre demande de diagnostic projet a bien été transmise au réseau d’accompagnement partenaire du 93.',
      );
      setSecteur('');
      setBesoin('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="typo-h2 text-ink">Entrepreneuriat &amp; Initiatives du 93</h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {PARTNER_NETWORKS.map((net) => (
          <Card key={net.name} surface="200" padding="md">
            <CardHeader>
              <Badge tone="brand">Réseau partenaire</Badge>
              <CardTitle>{net.name}</CardTitle>
              <CardDescription>{net.focus}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      {projects.length > 0 && (
        <Card surface="300" padding="md">
          <CardHeader>
            <CardTitle>Initiatives et projets locaux suivis</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {projects.slice(0, 4).map((project) => (
                <li
                  key={project.id}
                  className="rounded-sm border border-border bg-surface-100 p-3"
                >
                  <p className="text-sm font-semibold text-ink">{project.title}</p>
                  {project.description && (
                    <p className="mt-0.5 text-xs text-ink-muted">{project.description}</p>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card surface="100" padding="lg">
        <CardHeader>
          <CardTitle>Demander un diagnostic de projet</CardTitle>
          <CardDescription>
            Présentez votre activité pour être orienté·e vers l&apos;interlocuteur le plus adapté.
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
              id="ent-stade"
              label="Avancement du projet"
              value={stade}
              onChange={(e) => setStade(e.target.value)}
              options={[
                { value: 'Idée à structurer', label: 'Idée à structurer' },
                { value: 'Plan de trésorerie / financement', label: 'Plan de trésorerie / financement' },
                { value: 'Activité déjà lancée', label: 'Activité déjà lancée' },
              ]}
            />
            <TextField
              id="ent-secteur"
              label="Activité envisagée et commune"
              required
              value={secteur}
              onChange={(e) => setSecteur(e.target.value)}
              placeholder="Ex. Services éco-responsables à Montreuil"
            />
            <TextareaField
              id="ent-besoin"
              label="Votre besoin prioritaire"
              required
              value={besoin}
              onChange={(e) => setBesoin(e.target.value)}
              placeholder="Choix du statut, financement, mentorat ou local"
            />
            <Button type="submit" variant="cta" loading={submitting}>
              Envoyer ma demande d&apos;orientation
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
