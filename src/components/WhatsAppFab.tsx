import { Locale } from '../types/site';

interface WhatsAppFabProps {
  locale: Locale;
}

const WHATSAPP_NUMBER = '962792302515';

export function WhatsAppFab({ locale }: WhatsAppFabProps) {
  const prefilledText =
    locale === 'ar'
      ? 'مرحباً فريق إيليت ستوك، أود الاستفسار عن خدمات جرد المخزون وحصر الأصول.'
      : 'Hello Elite Stock team, I would like to inquire about inventory auditing services.';

  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(prefilledText)}`;
  const label = locale === 'ar' ? 'واتساب' : 'WhatsApp';
  const ariaLabel =
    locale === 'ar'
      ? 'بدء محادثة مباشرة عبر واتساب على الرقم +962 7 9230 2515'
      : 'Start a WhatsApp conversation with support at +962 7 9230 2515';

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      title={ariaLabel}
      className="fixed bottom-5 end-5 sm:bottom-6 sm:end-6 z-40 h-12 w-12 sm:w-auto sm:px-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#15803D] hover:bg-[#166534] text-white border border-black/10 dark:border-white/15 shadow-lg transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-50 dark:focus-visible:ring-offset-[#0A0A0A]"
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="w-5 h-5 shrink-0"
      >
        <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.313-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.531.25.609.859 2.109.938 2.266.078.156.125.344.031.547-.094.203-.156.344-.313.516-.156.172-.328.391-.469.531-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.078.188-.203.797-.938 1.016-1.25.219-.313.422-.266.719-.156.297.109 1.875.891 2.188 1.047.313.156.516.234.594.375.078.141.078.813-.172 1.516z" />
      </svg>
      <span className="hidden sm:inline text-sm font-semibold">{label}</span>
    </a>
  );
}
