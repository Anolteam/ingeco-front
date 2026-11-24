import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type {
  ChangePasswordDTO,
  StatutUsager,
  UpdateUserDTO,
  UserRead,
} from '../../types/auth';

export interface ProfileSectionProps {
  user: UserRead;
  loading?: boolean;
  error?: string | null;
  successMessage?: string | null;
  onUpdateProfile: (dto: UpdateUserDTO) => Promise<UserRead | void>;
  onChangePassword: (dto: ChangePasswordDTO) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

const COMMUNES_93: readonly string[] = [
  'Aubervilliers',
  'Aulnay-sous-Bois',
  'Bagnolet',
  'Bobigny',
  'Bondy',
  'Clichy-sous-Bois',
  'Coubron',
  'Drancy',
  'Dugny',
  'Épinay-sur-Seine',
  'Gagny',
  'Gournay-sur-Marne',
  "L'Île-Saint-Denis",
  'La Courneuve',
  'Le Blanc-Mesnil',
  'Le Bourget',
  'Le Pré-Saint-Gervais',
  'Le Raincy',
  'Les Lilas',
  'Les Pavillons-sous-Bois',
  'Livry-Gargan',
  'Montfermeil',
  'Montreuil',
  'Neuilly-Plaisance',
  'Neuilly-sur-Marne',
  'Noisy-le-Grand',
  'Noisy-le-Sec',
  'Pantin',
  'Pierrefitte-sur-Seine',
  'Romainville',
  'Rosny-sous-Bois',
  'Saint-Denis',
  'Saint-Ouen-sur-Seine',
  'Sevran',
  'Stains',
  'Tremblay-en-France',
  'Vaujours',
  'Villemomble',
  'Villepinte',
  'Villetaneuse',
];

const STATUT_OPTIONS: ReadonlyArray<{ value: StatutUsager; label: string }> = [
  { value: 'habitant', label: 'Habitant du territoire' },
  { value: 'jeune', label: 'Jeune (16–25 ans)' },
  { value: 'etudiant', label: 'Étudiant / En formation' },
  { value: 'demandeur_emploi', label: "Demandeur d'emploi" },
  { value: 'porteur_projet', label: 'Porteur de projet / Entrepreneur' },
  { value: 'senior', label: 'Senior' },
];

const CHAUFFEUR_ACTIVITY_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'actif', label: 'Actif' },
  { value: 'en_pause', label: 'En pause' },
  { value: 'inactif', label: 'Indisponible' },
];

const PROFIL_LABELS: Record<UserRead['type_profil'], string> = {
  usager: 'Usager',
  chauffeur: 'Chauffeur solidaire',
  partenaire: 'Partenaire',
  admin: 'Administrateur',
};

const INPUT_CLASS =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

export function ProfileSection({
  user,
  loading = false,
  error = null,
  successMessage = null,
  onUpdateProfile,
  onChangePassword,
  onDeleteAccount,
}: ProfileSectionProps) {
  const [prenom, setPrenom] = useState(user.prenom);
  const [nom, setNom] = useState(user.nom);
  const [telephone, setTelephone] = useState(user.telephone ?? '');
  const [dateNaissance, setDateNaissance] = useState(user.date_naissance ?? '');
  const [communeResidence, setCommuneResidence] = useState(user.commune_residence ?? '');
  const [statut, setStatut] = useState(user.statut ?? 'habitant');
  const [centresInteret, setCentresInteret] = useState(user.centres_interet ?? '');

  const [statutPrioritaire, setStatutPrioritaire] = useState(
    user.usager_profile?.statut_prioritaire ?? false,
  );
  const [besoinPmr, setBesoinPmr] = useState(user.usager_profile?.besoin_pmr ?? false);

  const [numPermis, setNumPermis] = useState(user.chauffeur_profile?.num_permis ?? '');
  const [numCarteVtc, setNumCarteVtc] = useState(user.chauffeur_profile?.num_carte_vtc ?? '');
  const [enInsertion, setEnInsertion] = useState(user.chauffeur_profile?.en_insertion ?? true);
  const [statutActivite, setStatutActivite] = useState(
    user.chauffeur_profile?.statut_activite ?? 'actif',
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelDeleteBtnRef = useRef<HTMLButtonElement | null>(null);
  const deleteTitleId = useId();
  const communesListId = useId();

  useEffect(() => {
    setPrenom(user.prenom);
    setNom(user.nom);
    setTelephone(user.telephone ?? '');
    setDateNaissance(user.date_naissance ?? '');
    setCommuneResidence(user.commune_residence ?? '');
    setStatut(user.statut ?? 'habitant');
    setCentresInteret(user.centres_interet ?? '');
    setStatutPrioritaire(user.usager_profile?.statut_prioritaire ?? false);
    setBesoinPmr(user.usager_profile?.besoin_pmr ?? false);
    setNumPermis(user.chauffeur_profile?.num_permis ?? '');
    setNumCarteVtc(user.chauffeur_profile?.num_carte_vtc ?? '');
    setEnInsertion(user.chauffeur_profile?.en_insertion ?? true);
    setStatutActivite(user.chauffeur_profile?.statut_activite ?? 'actif');
  }, [user]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) {
      return;
    }

    if (isDeleteModalOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      cancelDeleteBtnRef.current?.focus();
      return;
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [isDeleteModalOpen]);

  useEffect(() => {
    if (!isDeleteModalOpen) {
      return;
    }

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsDeleteModalOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDeleteModalOpen]);

  const activeError = localError ?? error;
  const activeSuccess = localSuccess ?? successMessage;
  const hasCustomStatut = statut !== '' && !STATUT_OPTIONS.some((opt) => opt.value === statut);
  const hasCustomActivite =
    statutActivite !== '' &&
    !CHAUFFEUR_ACTIVITY_OPTIONS.some((opt) => opt.value === statutActivite);

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    const trimmedPrenom = prenom.trim();
    const trimmedNom = nom.trim();

    if (!trimmedPrenom || !trimmedNom) {
      setLocalError('Le prénom et le nom sont obligatoires.');
      return;
    }

    const dto: UpdateUserDTO = {
      prenom: trimmedPrenom,
      nom: trimmedNom,
      telephone: telephone.trim() || null,
      date_naissance: dateNaissance || null,
      commune_residence: communeResidence.trim() || null,
      statut: statut.trim() || null,
      centres_interet: centresInteret.trim() || null,
    };

    if (user.type_profil === 'usager') {
      dto.usager_profile = {
        statut_prioritaire: statutPrioritaire,
        besoin_pmr: besoinPmr,
      };
    } else if (user.type_profil === 'chauffeur') {
      const trimmedPermis = numPermis.trim();
      if (!trimmedPermis) {
        setLocalError('Le numéro de permis est obligatoire pour un profil chauffeur.');
        return;
      }
      dto.chauffeur_profile = {
        num_permis: trimmedPermis,
        num_carte_vtc: numCarteVtc.trim() || null,
        en_insertion: enInsertion,
        statut_activite: statutActivite.trim() || 'actif',
      };
    }

    try {
      await onUpdateProfile(dto);
    } catch {
      // Handled via parent/hook error prop
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    if (!currentPassword) {
      setLocalError('Veuillez saisir votre mot de passe actuel.');
      return;
    }
    if (newPassword.length < 8) {
      setLocalError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError('La confirmation du mot de passe ne correspond pas.');
      return;
    }

    try {
      await onChangePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      // Handled via parent/hook error prop
    }
  };

  const handleConfirmDelete = async () => {
    setLocalError(null);
    setLocalSuccess(null);
    try {
      await onDeleteAccount();
      setIsDeleteModalOpen(false);
    } catch {
      setIsDeleteModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {activeError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {activeError}
        </div>
      )}

      {activeSuccess && !activeError && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-teal-200 bg-brand-50 px-4 py-3 text-sm text-brand-700"
        >
          {activeSuccess}
        </div>
      )}

      <form
        onSubmit={handleProfileSubmit}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Mes informations personnelles</h3>
            <p className="text-sm text-slate-500">
              Compte {PROFIL_LABELS[user.type_profil]} — {user.email}
            </p>
          </div>
          <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {PROFIL_LABELS[user.type_profil]}
          </span>
        </div>

        <fieldset className="space-y-4">
          <legend className="text-sm font-bold text-slate-800">Identité</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-prenom"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Prénom
              </label>
              <input
                id="profile-prenom"
                type="text"
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                maxLength={50}
                className={INPUT_CLASS}
                required
              />
            </div>

            <div>
              <label
                htmlFor="profile-nom"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Nom
              </label>
              <input
                id="profile-nom"
                type="text"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                maxLength={50}
                className={INPUT_CLASS}
                required
              />
            </div>

            <div>
              <label
                htmlFor="profile-telephone"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Téléphone
              </label>
              <input
                id="profile-telephone"
                type="tel"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                maxLength={20}
                placeholder="Ex : 06 12 34 56 78"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="profile-date-naissance"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Date de naissance
              </label>
              <input
                id="profile-date-naissance"
                type="date"
                value={dateNaissance}
                onChange={(e) => setDateNaissance(e.target.value)}
                min="1900-01-01"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 pt-4 border-t border-slate-100">
          <legend className="text-sm font-bold text-slate-800">Territoire &amp; Situation</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-commune"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Commune de résidence (Seine-Saint-Denis 93)
              </label>
              <input
                id="profile-commune"
                type="text"
                list={communesListId}
                value={communeResidence}
                onChange={(e) => setCommuneResidence(e.target.value)}
                maxLength={100}
                placeholder="Ex : Bobigny, Saint-Denis, Montreuil..."
                className={INPUT_CLASS}
              />
              <datalist id={communesListId}>
                {COMMUNES_93.map((commune) => (
                  <option key={commune} value={commune} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="profile-statut"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Votre situation actuelle
              </label>
              <select
                id="profile-statut"
                value={statut}
                onChange={(e) => setStatut(e.target.value)}
                className={INPUT_CLASS}
              >
                {STATUT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
                {hasCustomStatut && <option value={statut}>{statut}</option>}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-centres-interet"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Vos centres d&apos;intérêt et objectifs
            </label>
            <textarea
              id="profile-centres-interet"
              rows={3}
              value={centresInteret}
              onChange={(e) => setCentresInteret(e.target.value)}
              maxLength={1000}
              placeholder="Ex : Emploi logistique, remise à niveau numérique, création d'entreprise..."
              className={INPUT_CLASS}
            />
          </div>
        </fieldset>

        {user.type_profil === 'usager' && (
          <fieldset className="space-y-3 pt-4 border-t border-slate-100">
            <legend className="text-sm font-bold text-slate-800">
              Profil spécialisé — Usager
            </legend>
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={statutPrioritaire}
                  onChange={(e) => setStatutPrioritaire(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>Je bénéficie d&apos;un accompagnement prioritaire (insertion / QPV)</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={besoinPmr}
                  onChange={(e) => setBesoinPmr(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>J&apos;ai besoin d&apos;un accueil ou transport accessible (PMR)</span>
              </label>
            </div>
          </fieldset>
        )}

        {user.type_profil === 'chauffeur' && (
          <fieldset className="space-y-4 pt-4 border-t border-slate-100">
            <legend className="text-sm font-bold text-slate-800">
              Profil spécialisé — Chauffeur
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-num-permis"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Numéro de permis de conduire
                </label>
                <input
                  id="profile-num-permis"
                  type="text"
                  value={numPermis}
                  onChange={(e) => setNumPermis(e.target.value)}
                  maxLength={50}
                  className={INPUT_CLASS}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="profile-num-vtc"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Numéro de carte VTC (optionnel)
                </label>
                <input
                  id="profile-num-vtc"
                  type="text"
                  value={numCarteVtc}
                  onChange={(e) => setNumCarteVtc(e.target.value)}
                  maxLength={50}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="profile-statut-activite"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Statut d&apos;activité
                </label>
                <select
                  id="profile-statut-activite"
                  value={statutActivite}
                  onChange={(e) => setStatutActivite(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {CHAUFFEUR_ACTIVITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                  {hasCustomActivite && (
                    <option value={statutActivite}>{statutActivite}</option>
                  )}
                </select>
              </div>

              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enInsertion}
                    onChange={(e) => setEnInsertion(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>Chauffeur en parcours d&apos;insertion</span>
                </label>
              </div>
            </div>
          </fieldset>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition disabled:opacity-50"
          >
            {loading ? 'Enregistrement...' : 'Enregistrer mon profil'}
          </button>
        </div>
      </form>

      <form
        onSubmit={handlePasswordSubmit}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div>
          <h3 className="text-lg font-bold text-slate-900">Changer mon mot de passe</h3>
          <p className="text-sm text-slate-500">
            Choisissez un mot de passe d&apos;au moins 8 caractères.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="password-current"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Mot de passe actuel
            </label>
            <input
              id="password-current"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              className={INPUT_CLASS}
              required
            />
          </div>

          <div>
            <label
              htmlFor="password-new"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nouveau mot de passe
            </label>
            <input
              id="password-new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              className={INPUT_CLASS}
              required
            />
          </div>

          <div>
            <label
              htmlFor="password-confirm"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Confirmer le nouveau mot de passe
            </label>
            <input
              id="password-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              className={INPUT_CLASS}
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition disabled:opacity-50"
          >
            Mettre à jour le mot de passe
          </button>
        </div>
      </form>

      <section
        aria-labelledby="danger-zone-heading"
        className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6 space-y-3"
      >
        <h3 id="danger-zone-heading" className="text-base font-bold text-rose-900">
          Droit à l&apos;effacement (RGPD) — Suppression du compte
        </h3>
        <p className="text-sm text-rose-800">
          La suppression de votre compte efface définitivement votre profil, vos favoris et vos
          démarches. Cette action est irréversible.
        </p>
        <div>
          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            disabled={loading}
            className="rounded-xl border border-rose-300 bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 transition disabled:opacity-50"
          >
            Supprimer mon compte
          </button>
        </div>
      </section>

      <dialog
        ref={deleteDialogRef}
        hidden={!isDeleteModalOpen}
        aria-labelledby={deleteTitleId}
        aria-modal="true"
        onCancel={(event) => {
          event.preventDefault();
          setIsDeleteModalOpen(false);
        }}
        onClose={() => setIsDeleteModalOpen(false)}
        className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-slate-800 shadow-2xl backdrop:bg-slate-900/60"
      >
        {isDeleteModalOpen && (
          <div className="space-y-4">
            <h4 id={deleteTitleId} className="text-lg font-bold text-rose-900">
              Confirmer la suppression de votre compte
            </h4>
            <p className="text-sm leading-relaxed text-slate-700">
              Conformément à votre droit à l&apos;effacement RGPD, toutes vos données personnelles,
              vos favoris et vos démarches seront supprimés définitivement.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                ref={cancelDeleteBtnRef}
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleConfirmDelete()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {loading ? 'Suppression...' : 'Confirmer la suppression définitive'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
