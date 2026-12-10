import {
  Cloud,
  CloudAlert,
  CloudOff,
  Globe,
  HardDrive,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import { StocktakingStrings } from '../data/stocktakingStrings';
import { AppUser, ThemeMode } from '../types/stocktaking';
import { CloudSyncState } from '../utils/cloudSync';
import { BrandLogo } from './BrandLogo';

interface AppHeaderProps {
  strings: StocktakingStrings;
  theme: ThemeMode;
  currentUser: AppUser | null;
  syncState: CloudSyncState;
  pendingCount: number;
  onSyncNow: () => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onSwitchUser: () => void;
}

export function AppHeader({
  strings,
  theme,
  currentUser,
  syncState,
  pendingCount,
  onSyncNow,
  onToggleLocale,
  onToggleTheme,
  onSwitchUser,
}: AppHeaderProps) {
  const syncStrings = strings.header.sync;

  const renderSyncControl = () => {
    if (!currentUser) return null;

    if (syncState === 'synced') {
      return (
        <button
          type="button"
          onClick={onSyncNow}
          title={syncStrings.syncedLabel}
          aria-label={syncStrings.syncNowAria}
          className="min-h-[38px] sm:min-h-[44px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200 hover:border-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
          <Cloud className="w-3.5 h-3.5 shrink-0 hidden sm:block" aria-hidden="true" />
          <span className="hidden md:inline">{syncStrings.syncedLabel}</span>
          <span className="md:hidden">{syncStrings.syncedShort}</span>
        </button>
      );
    }

    if (syncState === 'syncing') {
      return (
        <div
          role="status"
          className="min-h-[38px] sm:min-h-[44px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50 dark:bg-sky-950/35 text-sky-800 dark:text-sky-200 whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          <span>{syncStrings.syncingLabel}</span>
        </div>
      );
    }

    if (syncState === 'offline') {
      const label =
        pendingCount > 0
          ? syncStrings.offlinePendingLabel(pendingCount)
          : syncStrings.offlineLabel;
      const shortLabel =
        pendingCount > 0
          ? `${syncStrings.offlineShort} (${pendingCount})`
          : syncStrings.offlineShort;

      return (
        <div
          role="status"
          title={label}
          className="min-h-[38px] sm:min-h-[44px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200 whitespace-nowrap shrink-0"
        >
          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
          <CloudOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">{label}</span>
          <span className="md:hidden">{shortLabel}</span>
        </div>
      );
    }

    if (syncState === 'pending' || syncState === 'error') {
      const isError = syncState === 'error';
      const label = isError
        ? syncStrings.errorLabel
        : syncStrings.pendingLabel(Math.max(1, pendingCount));
      return (
        <button
          type="button"
          onClick={onSyncNow}
          aria-label={syncStrings.syncNowAria}
          className={`min-h-[38px] sm:min-h-[44px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] ${
            isError
              ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200 hover:border-rose-400'
              : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100 hover:border-[#F75D08]'
          }`}
        >
          {isError ? (
            <CloudAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <UploadCloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{label}</span>
          <span className="px-1.5 py-0.5 rounded-md bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 text-[10px] font-bold">
            {syncStrings.syncNowBtn}
          </span>
        </button>
      );
    }

    // local-only (PIN login without active Firebase cloud session)
    const localLabel =
      pendingCount > 0
        ? syncStrings.localOnlyPendingLabel(pendingCount)
        : syncStrings.localOnlyLabel;
    return (
      <div
        role="status"
        title={syncStrings.localOnlyHint}
        className="min-h-[38px] sm:min-h-[44px] px-2.5 sm:px-3 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-700 dark:text-neutral-300 whitespace-nowrap shrink-0"
      >
        <HardDrive
          className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45] shrink-0"
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{localLabel}</span>
        {pendingCount > 0 && <span className="sm:hidden">{pendingCount}</span>}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 min-h-[60px] py-1.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md transition-colors">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <BrandLogo alt={strings.appName} size="sm" />
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-neutral-950 dark:text-white truncate">
              {strings.appName}
            </h1>
            {currentUser && (
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate hidden sm:block">
                {currentUser.name} ·{' '}
                {currentUser.role === 'owner'
                  ? strings.header.roleOwner
                  : strings.header.roleCounter}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap justify-end">
          {renderSyncControl()}

          {currentUser && (
            <button
              type="button"
              onClick={onSwitchUser}
              title={strings.header.switchUser}
              aria-label={`${strings.header.switchUser}: ${currentUser.name}`}
              className="min-h-[38px] sm:min-h-[44px] px-2.5 sm:px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-xl hover:border-[#F75D08] dark:hover:border-[#FE8F45] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
            >
              {currentUser.role === 'owner' ? (
                <ShieldCheck
                  className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <UserCheck
                  className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="max-w-[76px] sm:max-w-[140px] truncate">{currentUser.name}</span>
              <LogOut className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
            </button>
          )}

          {/* Language Toggle */}
          <button
            type="button"
            onClick={onToggleLocale}
            aria-label={strings.langToggleAria}
            className="min-h-[38px] sm:min-h-[44px] px-2.5 sm:px-3 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-xl hover:border-[#F75D08] dark:hover:border-[#FE8F45] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
          >
            <Globe className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
            <span>{strings.langToggle}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? strings.themeToDark : strings.themeToLight}
            title={theme === 'light' ? strings.themeToDark : strings.themeToLight}
            className="min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] inline-flex items-center justify-center text-neutral-800 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-xl hover:border-[#F75D08] dark:hover:border-[#FE8F45] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 text-[#FE8F45]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
