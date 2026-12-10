import { useState } from 'react';
import { Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { Locale, SiteContent, ThemeMode } from '../types/site';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  content: SiteContent;
  locale: Locale;
  theme: ThemeMode;
  activeView: 'home' | 'elite-app';
  onNavigate: (linkId: string, href: string) => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
}

export function Header({
  content,
  locale,
  theme,
  activeView,
  onNavigate,
  onToggleLocale,
  onToggleTheme,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const eliteAppLink = content.navLinks.find((link) => link.id === 'elite-app');

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    linkId: string,
    href: string
  ) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(linkId, href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Brand Logo */}
        <a
          href="#top"
          aria-label={content.brandName}
          onClick={(e) => handleLinkClick(e, 'top', '#top')}
          className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] rounded-lg"
        >
          <BrandLogo alt={content.brandName} size="sm" />
        </a>

        {/* Zone 2: Visible single-line navigation links starting from md (768px+) */}
        <nav
          aria-label={locale === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation'}
          className="hidden md:flex items-center gap-4 lg:gap-7"
        >
          {content.navLinks.map((link) => {
            const isActiveApp = activeView === 'elite-app' && link.id === 'elite-app';
            return (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.id, link.href)}
                className={`text-xs lg:text-sm font-medium underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] rounded-sm ${
                  isActiveApp
                    ? 'text-[#C84600] dark:text-[#FE8F45] underline font-semibold'
                    : 'text-neutral-700 dark:text-neutral-300 hover:text-[#C84600] dark:hover:text-[#FE8F45]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Direct Elite App link on mobile + Language, Theme & Primary CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {eliteAppLink && (
            <a
              href={eliteAppLink.href}
              onClick={(e) => handleLinkClick(e, eliteAppLink.id, eliteAppLink.href)}
              className={`md:hidden h-9 px-2.5 inline-flex items-center justify-center text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] ${
                activeView === 'elite-app'
                  ? 'border-[#F75D08] bg-[#F75D08]/10 text-[#C84600] dark:text-[#FE8F45]'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-800 dark:text-neutral-200 hover:border-[#F75D08]'
              }`}
            >
              {eliteAppLink.label}
            </a>
          )}

          <button
            type="button"
            onClick={onToggleLocale}
            aria-label={locale === 'ar' ? 'Switch language to English' : 'تغيير اللغة إلى العربية'}
            className="h-9 sm:h-10 px-2.5 sm:px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-lg hover:border-[#F75D08] dark:hover:border-[#FE8F45] hover:text-neutral-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
            <span>{content.langToggleLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? content.themeLabels.toDark : content.themeLabels.toLight}
            title={theme === 'light' ? content.themeLabels.toDark : content.themeLabels.toLight}
            className="h-9 w-9 sm:h-10 sm:w-10 inline-flex items-center justify-center text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-lg hover:border-[#F75D08] dark:hover:border-[#FE8F45] hover:text-neutral-950 dark:hover:text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] cursor-pointer"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 text-[#FE8F45]" aria-hidden="true" />
            )}
          </button>

          <a
            href="#request-audit"
            onClick={(e) => handleLinkClick(e, 'request-audit', '#request-audit')}
            className="hidden sm:inline-flex h-10 px-4 items-center justify-center text-xs sm:text-sm font-semibold text-white dark:text-neutral-950 bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
          >
            {content.navCta}
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={locale === 'ar' ? 'فتح القائمة' : 'Toggle menu'}
            className="md:hidden h-9 w-9 inline-flex items-center justify-center text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-lg hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Panel */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0A0A0A] px-4 py-4">
          <nav className="flex flex-col gap-2">
            {content.navLinks.map((link) => {
              const isActiveApp = activeView === 'elite-app' && link.id === 'elite-app';
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.id, link.href)}
                  className={`px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                    isActiveApp
                      ? 'bg-[#F75D08]/10 text-[#C84600] dark:text-[#FE8F45] font-semibold'
                      : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#141414]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <a
              href="#request-audit"
              onClick={(e) => handleLinkClick(e, 'request-audit', '#request-audit')}
              className="mt-2 h-11 px-4 inline-flex items-center justify-center text-sm font-semibold text-white dark:text-neutral-950 bg-[#D94B02] dark:bg-[#F75D08] rounded-lg"
            >
              {content.navCta}
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
