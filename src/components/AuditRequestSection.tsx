import { FormEvent, useEffect, useState } from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import { Locale, SiteContent } from '../types/site';

interface AuditRequestSectionProps {
  contact: SiteContent['contact'];
  locale: Locale;
}

export function AuditRequestSection({ contact, locale }: AuditRequestSectionProps) {
  const { form } = contact;

  const [company, setCompany] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(form.serviceOptions[0] ?? '');
  const [scale, setScale] = useState(form.scaleOptions[0] ?? '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setService(form.serviceOptions[0] ?? '');
    setScale(form.scaleOptions[0] ?? '');
    setError('');
  }, [locale, form.serviceOptions, form.scaleOptions]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    const phoneDigits = phone.replace(/\D/g, '');

    if (!company.trim() || !name.trim() || !emailValid || phoneDigits.length < 7) {
      setError(form.validationError);
      return;
    }

    setError('');
    setSubmitted(true);
  };

  const handleReset = () => {
    setCompany('');
    setName('');
    setEmail('');
    setPhone('');
    setNotes('');
    setError('');
    setSubmitted(false);
  };

  return (
    <section
      id="request-audit"
      className="py-16 sm:py-24 border-b border-neutral-200 dark:border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs sm:text-sm font-semibold text-[#C84600] dark:text-[#FE8F45] mb-3">
              {contact.kicker}
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-neutral-950 dark:text-white text-balance mb-4">
              {contact.title}
            </h2>
            <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed mb-8">
              {contact.subtitle}
            </p>

            <ul className="space-y-4 pt-6 border-t border-neutral-200 dark:border-neutral-800">
              {contact.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-start gap-3 text-sm sm:text-base text-neutral-800 dark:text-neutral-200"
                >
                  <Check
                    className="w-4 h-4 mt-1 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8">
            {submitted ? (
              <div className="py-8 flex flex-col items-start gap-5">
                <CheckCircle2
                  className="w-10 h-10 text-[#C84600] dark:text-[#FE8F45]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white mb-2">
                    {form.successTitle}
                  </h3>
                  <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-xl">
                    {form.successMessage}
                  </p>
                </div>

                <div className="w-full pt-5 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {form.companyLabel}
                    </div>
                    <div className="font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5">
                      {company}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {form.serviceLabel}
                    </div>
                    <div className="font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5">
                      {service}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-2 h-11 px-5 inline-flex items-center justify-center text-sm font-semibold text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
                >
                  {form.resetLabel}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {error && (
                  <div
                    role="alert"
                    className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-sm text-rose-800 dark:text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="audit-company"
                      className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-2"
                    >
                      {form.companyLabel}
                    </label>
                    <input
                      id="audit-company"
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={form.companyPlaceholder}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="audit-name"
                      className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-2"
                    >
                      {form.nameLabel}
                    </label>
                    <input
                      id="audit-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={form.namePlaceholder}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="audit-email"
                      className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-2"
                    >
                      {form.emailLabel}
                    </label>
                    <input
                      id="audit-email"
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={form.emailPlaceholder}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="audit-phone"
                      className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-2"
                    >
                      {form.phoneLabel}
                    </label>
                    <input
                      id="audit-phone"
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={form.phonePlaceholder}
                      className="w-full h-11 px-3.5 text-sm font-mono tabular-nums rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="audit-service"
                      className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-2"
                    >
                      {form.serviceLabel}
                    </label>
                    <select
                      id="audit-service"
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    >
                      {form.serviceOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="audit-scale"
                      className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-2"
                    >
                      {form.scaleLabel}
                    </label>
                    <select
                      id="audit-scale"
                      value={scale}
                      onChange={(e) => setScale(e.target.value)}
                      className="w-full h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    >
                      {form.scaleOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="audit-notes"
                    className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-2"
                  >
                    {form.notesLabel}
                  </label>
                  <textarea
                    id="audit-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={form.notesPlaceholder}
                    className="w-full p-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto h-12 px-7 inline-flex items-center justify-center text-sm sm:text-base font-semibold text-white dark:text-neutral-950 bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
                >
                  {form.submitLabel}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
