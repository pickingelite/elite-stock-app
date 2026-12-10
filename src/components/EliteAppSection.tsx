import { ArrowLeft, ArrowRight, Camera, Check, MessageCircle, ScanBarcode } from 'lucide-react';
import { Locale, SiteContent } from '../types/site';
import { ResilientImage } from './ResilientImage';

interface EliteAppSectionProps {
  eliteApp: SiteContent['eliteApp'];
  locale: Locale;
  isDedicatedPage?: boolean;
  onOpenDedicatedPage?: () => void;
  onBackToHome?: () => void;
}

const WHATSAPP_NUMBER = '962792302515';

export function EliteAppSection({
  eliteApp,
  locale,
  isDedicatedPage = false,
  onOpenDedicatedPage,
  onBackToHome,
}: EliteAppSectionProps) {
  const invoiceMode = eliteApp.modes[0];
  const mobileCountMode = eliteApp.modes[1];
  const BackArrow = locale === 'ar' ? ArrowRight : ArrowLeft;
  const ForwardArrow = locale === 'ar' ? ArrowLeft : ArrowRight;

  const whatsappDemoUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    eliteApp.demoWhatsappPrefill
  )}`;

  return (
    <section
      id="elite-app"
      className={`${
        isDedicatedPage ? 'pt-10 pb-20 sm:pt-14 sm:pb-24' : 'py-16 sm:py-24'
      } border-b border-neutral-200 dark:border-neutral-800`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {isDedicatedPage && onBackToHome && (
          <div className="mb-8">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:text-[#C84600] dark:hover:text-[#FE8F45] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] rounded-md"
            >
              <BackArrow className="w-4 h-4" aria-hidden="true" />
              <span>{eliteApp.backToHomeLabel}</span>
            </button>
          </div>
        )}

        {/* Top Split Header + Photo */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch mb-10">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-4">
              <span>{eliteApp.kicker}</span>
              {eliteApp.targetAudience.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-2 font-medium text-neutral-500 dark:text-neutral-400"
                >
                  <span aria-hidden="true">·</span>
                  <span>{item}</span>
                </span>
              ))}
            </div>

            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance mb-4">
              {eliteApp.title}
            </h2>
            <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed mb-8 max-w-2xl">
              {eliteApp.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={whatsappDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 px-6 inline-flex items-center justify-center gap-2.5 text-sm sm:text-base font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{eliteApp.demoWhatsappCta}</span>
              </a>

              {!isDedicatedPage && onOpenDedicatedPage && (
                <button
                  type="button"
                  onClick={onOpenDedicatedPage}
                  className="h-12 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 hover:border-[#F75D08] dark:hover:border-[#FE8F45] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
                >
                  <span>{eliteApp.openDedicatedLabel}</span>
                  <ForwardArrow className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-64 sm:h-80 lg:h-full min-h-[260px] rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-black">
              <ResilientImage
                src={eliteApp.image}
                alt={eliteApp.imageAlt}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full Feature Matrix: Both Purchase Invoices & Mobile Counting Visible Simultaneously */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pillar 1: Purchase Invoice Automation */}
          {invoiceMode && (
            <article className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
                  <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{invoiceMode.tabLabel}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white mb-2.5 text-balance">
                  {invoiceMode.headline}
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mb-6">
                  {invoiceMode.summary}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-6 border-t border-neutral-200 dark:border-neutral-800">
                  {invoiceMode.steps.map((step) => (
                    <div key={step.index} className="flex flex-col gap-1.5">
                      <div className="text-xs font-mono font-semibold text-[#C84600] dark:text-[#FE8F45] tabular-nums">
                        {step.index}.
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                        {step.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          )}

          {/* Pillar 2: Mobile Phone Inventory Counting */}
          {mobileCountMode && (
            <article className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
                  <ScanBarcode className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{mobileCountMode.tabLabel}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white mb-2.5 text-balance">
                  {mobileCountMode.headline}
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mb-6">
                  {mobileCountMode.summary}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-6 border-t border-neutral-200 dark:border-neutral-800">
                  {mobileCountMode.steps.map((step) => (
                    <div key={step.index} className="flex flex-col gap-1.5">
                      <div className="text-xs font-mono font-semibold text-[#C84600] dark:text-[#FE8F45] tabular-nums">
                        {step.index}.
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                        {step.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          )}
        </div>

        {/* Dedicated Sector Highlights (Pharmacies & Supermarkets) */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {eliteApp.sectorHighlights.map((sector) => (
            <div
              key={sector.title}
              className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8"
            >
              <h3 className="text-lg font-bold text-neutral-950 dark:text-white mb-4">
                {sector.title}
              </h3>
              <ul className="space-y-2.5">
                {sector.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed"
                  >
                    <Check
                      className="w-4 h-4 mt-1 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
