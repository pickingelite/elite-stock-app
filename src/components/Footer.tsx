import { SiteContent } from '../types/site';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  content: SiteContent;
  onNavigate: (linkId: string, href: string) => void;
}

export function Footer({ content, onNavigate }: FooterProps) {
  const { footer } = content;

  return (
    <footer className="py-12 sm:py-16 bg-neutral-100/70 dark:bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-neutral-200 dark:border-neutral-800">
          <div className="md:col-span-5">
            <a
              href="#top"
              aria-label={content.brandName}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('top', '#top');
              }}
              className="inline-flex items-center mb-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] rounded-lg"
            >
              <BrandLogo alt={content.brandName} size="md" />
            </a>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-md">
              {footer.summary}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold text-neutral-950 dark:text-neutral-100 mb-4">
              {footer.linksTitle}
            </h3>
            <ul className="space-y-2.5">
              {content.navLinks.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.id, link.href);
                    }}
                    className="text-sm text-neutral-600 dark:text-neutral-400 hover:text-[#C84600] dark:hover:text-[#FE8F45] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold text-neutral-950 dark:text-neutral-100 mb-4">
              {footer.contactTitle}
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-600 dark:text-neutral-400">
              <li>{footer.location}</li>
              <li dir="ltr" className="text-start font-mono tabular-nums">
                <a
                  href={`tel:${footer.phone.replace(/\s+/g, '')}`}
                  className="hover:text-[#C84600] dark:hover:text-[#FE8F45] transition-colors"
                >
                  {footer.phone}
                </a>
              </li>
              <li dir="ltr" className="text-start">
                <a
                  href={`mailto:${footer.email}`}
                  className="hover:text-[#C84600] dark:hover:text-[#FE8F45] transition-colors"
                >
                  {footer.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 text-xs text-neutral-500 dark:text-neutral-500">
          {footer.copyright}
        </div>
      </div>
    </footer>
  );
}
