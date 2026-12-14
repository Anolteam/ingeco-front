import { useState, type FormEvent } from 'react';
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SelectField,
  TextField,
  TextareaField,
} from '../ui';
import type { CreateOfferDTO, Offer, StatutOffre, TypeContrat } from '../../types/offer';
import { CONTRACT_OPTIONS } from './constants';

export interface OfferFormPanelProps {
  initialOffer: Offer | null;
  submitting: boolean;
  error: string | null;
  onSubmit: (dto: CreateOfferDTO) => Promise<void>;
  onCancel: () => void;
}

export function OfferFormPanel({
  initialOffer,
  submitting,
  error,
  onSubmit,
  onCancel,
}: OfferFormPanelProps) {
  const [intitule, setIntitule] = useState(initialOffer?.intitule_poste ?? '');
  const [entreprise, setEntreprise] = useState(initialOffer?.nom_entreprise ?? '');
  const [localisation, setLocalisation] = useState(initialOffer?.localisation ?? '');
  const [typeContrat, setTypeContrat] = useState<TypeContrat>(initialOffer?.type_contrat ?? 'CDI');
  const [salaire, setSalaire] = useState(initialOffer?.salaire ?? '');
  const [niveau, setNiveau] = useState(initialOffer?.niveau_etude_requis ?? '');
  const [contact, setContact] = useState(initialOffer?.contact_recruteur ?? '');
  const [tagsText, setTagsText] = useState(initialOffer?.tags.join(', ') ?? '');
  const [description, setDescription] = useState(initialOffer?.description ?? '');
  const [statut, setStatut] = useState<StatutOffre>(initialOffer?.statut ?? 'active');

  const isEditing = initialOffer !== null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const tags = tagsText
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    await onSubmit({
      intitule_poste: intitule.trim(),
      nom_entreprise: entreprise.trim(),
      localisation: localisation.trim(),
      type_contrat: typeContrat,
      salaire: salaire.trim() || null,
      niveau_etude_requis: niveau.trim() || null,
      contact_recruteur: contact.trim() || null,
      tags,
      description: description.trim(),
      statut,
    });
  };

  return (
    <Card surface="100" padding="lg">
      <CardHeader>
        <CardTitle>{isEditing ? "Modifier l'offre d'emploi" : "Publier une offre d'emploi"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {error && (
            <AlertBanner tone="danger" title="Impossible d'enregistrer">
              {error}
            </AlertBanner>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              id="offer-intitule"
              label="Intitulé du poste"
              required
              value={intitule}
              onChange={(e) => setIntitule(e.target.value)}
            />
            <TextField
              id="offer-entreprise"
              label="Entreprise / Structure"
              required
              value={entreprise}
              onChange={(e) => setEntreprise(e.target.value)}
            />
            <TextField
              id="offer-localisation"
              label="Localisation"
              required
              value={localisation}
              onChange={(e) => setLocalisation(e.target.value)}
            />
            <SelectField
              id="offer-contrat"
              label="Type de contrat"
              value={typeContrat}
              onChange={(e) => setTypeContrat(e.target.value as TypeContrat)}
              options={CONTRACT_OPTIONS.map((c) => ({ value: c, label: c }))}
            />
            <TextField
              id="offer-salaire"
              label="Rémunération"
              value={salaire}
              onChange={(e) => setSalaire(e.target.value)}
              placeholder="Ex. 1 900 € brut / mois"
            />
            <TextField
              id="offer-niveau"
              label="Niveau ou prérequis"
              value={niveau}
              onChange={(e) => setNiveau(e.target.value)}
              placeholder="Ex. Sans diplôme, Bac+2"
            />
            <TextField
              id="offer-contact"
              label="Contact recruteur"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Ex. recrutement@structure93.fr"
            />
            <SelectField
              id="offer-statut"
              label="Statut de publication"
              value={statut}
              onChange={(e) => setStatut(e.target.value as StatutOffre)}
              options={[
                { value: 'active', label: 'Ouverte' },
                { value: 'draft', label: 'Brouillon' },
                { value: 'closed', label: 'Clôturée' },
              ]}
            />
          </div>

          <TextField
            id="offer-tags"
            label="Mots-clés (séparés par une virgule)"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Ex. Numérique, Temps plein, Bobigny"
          />

          <TextareaField
            id="offer-description"
            label="Description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="cta" loading={submitting}>
              {isEditing ? 'Enregistrer les modifications' : "Publier l'offre"}
            </Button>
            <Button type="button" variant="secondary" onClick={onCancel}>
              Annuler
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
