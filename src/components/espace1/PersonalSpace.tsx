import { useId, useRef, useState, type KeyboardEvent } from 'react';
import type { ChangePasswordDTO, UpdateUserDTO, UserRead } from '../../types/auth';
import type {
  CreateDemarcheDTO,
  DemarcheFilters,
  DemarcheRead,
  UpdateDemarcheDTO,
} from '../../types/demarche';
import type { CreateFavoriDTO, FavoriRead, TypeEntiteFavori } from '../../types/favori';
import { DemarchesSection } from './DemarchesSection';
import { FavorisSection } from './FavorisSection';
import { ProfileSection } from './ProfileSection';

export type PersonalSpaceTab = 'profil' | 'favoris' | 'demarches';

export interface PersonalSpaceProps {
  user: UserRead;
  defaultTab?: PersonalSpaceTab;
  authLoading?: boolean;
  authError?: string | null;
  authSuccess?: string | null;
  onUpdateProfile: (dto: UpdateUserDTO) => Promise<UserRead | void>;
  onChangePassword: (dto: ChangePasswordDTO) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  favoris: FavoriRead[];
  favorisLoading?: boolean;
  favorisError?: string | null;
  favorisTypeFilter?: TypeEntiteFavori | '';
  onFavorisFilterChange?: (type: TypeEntiteFavori | '') => void;
  onAddFavori?: (dto: CreateFavoriDTO) => Promise<FavoriRead | void>;
  onRemoveFavori: (idFavori: number) => Promise<void>;
  offerTitleById?: Record<number, string>;
  demarches: DemarcheRead[];
  demarchesLoading?: boolean;
  demarchesError?: string | null;
  demarcheFilters?: DemarcheFilters;
  onDemarcheFiltersChange?: (filters: DemarcheFilters) => void;
  onCreateDemarche: (dto: CreateDemarcheDTO) => Promise<DemarcheRead | void>;
  onUpdateDemarcheStatus: (id: number, dto: UpdateDemarcheDTO) => Promise<DemarcheRead | void>;
}

const TABS: ReadonlyArray<{ id: PersonalSpaceTab; label: string }> = [
  { id: 'profil', label: 'Profil' },
  { id: 'favoris', label: 'Favoris' },
  { id: 'demarches', label: 'Démarches' },
];

export function PersonalSpace({
  user,
  defaultTab = 'profil',
  authLoading = false,
  authError = null,
  authSuccess = null,
  onUpdateProfile,
  onChangePassword,
  onDeleteAccount,
  favoris,
  favorisLoading = false,
  favorisError = null,
  favorisTypeFilter,
  onFavorisFilterChange,
  onAddFavori,
  onRemoveFavori,
  offerTitleById,
  demarches,
  demarchesLoading = false,
  demarchesError = null,
  demarcheFilters,
  onDemarcheFiltersChange,
  onCreateDemarche,
  onUpdateDemarcheStatus,
}: PersonalSpaceProps) {
  const [activeTab, setActiveTab] = useState<PersonalSpaceTab>(defaultTab);
  const tabRefs = useRef<Record<PersonalSpaceTab, HTMLButtonElement | null>>({
    profil: null,
    favoris: null,
    demarches: null,
  });
  const baseId = useId();

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return;
    }
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (currentIndex + delta + TABS.length) % TABS.length;
    const nextTab = TABS[nextIndex].id;
    setActiveTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  const getTabCount = (tabId: PersonalSpaceTab): number | null => {
    if (tabId === 'favoris') {
      return favoris.length;
    }
    if (tabId === 'demarches') {
      return demarches.length;
    }
    return null;
  };

  const activeTabId = `${baseId}-tab-${activeTab}`;
  const activePanelId = `${baseId}-panel-${activeTab}`;

  return (
    <section aria-labelledby={`${baseId}-heading`} className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div>
          <h2 id={`${baseId}-heading`} className="text-2xl font-extrabold text-slate-900">
            Mon espace personnel
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Gérez votre profil, vos favoris et le suivi de vos démarches en toute autonomie.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Sections de mon espace personnel"
          className="flex flex-wrap gap-2 border-t border-slate-100 pt-4"
        >
          {TABS.map((tab, index) => {
            const isSelected = activeTab === tab.id;
            const tabId = `${baseId}-tab-${tab.id}`;
            const panelId = `${baseId}-panel-${tab.id}`;
            const count = getTabCount(tab.id);

            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                id={tabId}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={panelId}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={
                  isSelected
                    ? 'inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition'
                    : 'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition'
                }
              >
                <span>{tab.label}</span>
                {count !== null && (
                  <span
                    aria-hidden="true"
                    className={
                      isSelected
                        ? 'rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold text-white'
                        : 'rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700'
                    }
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" id={activePanelId} aria-labelledby={activeTabId}>
        {activeTab === 'profil' && (
          <ProfileSection
            user={user}
            loading={authLoading}
            error={authError}
            successMessage={authSuccess}
            onUpdateProfile={onUpdateProfile}
            onChangePassword={onChangePassword}
            onDeleteAccount={onDeleteAccount}
          />
        )}

        {activeTab === 'favoris' && (
          <FavorisSection
            favoris={favoris}
            loading={favorisLoading}
            error={favorisError}
            typeFilter={favorisTypeFilter}
            onFilterChange={onFavorisFilterChange}
            onAddFavori={onAddFavori}
            onRemoveFavori={onRemoveFavori}
            offerTitleById={offerTitleById}
          />
        )}

        {activeTab === 'demarches' && (
          <DemarchesSection
            demarches={demarches}
            currentUser={user}
            loading={demarchesLoading}
            error={demarchesError}
            filters={demarcheFilters}
            onFiltersChange={onDemarcheFiltersChange}
            onCreateDemarche={onCreateDemarche}
            onUpdateStatus={onUpdateDemarcheStatus}
          />
        )}
      </div>
    </section>
  );
}
