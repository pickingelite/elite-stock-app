import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { StocktakingStrings } from '../data/stocktakingStrings';
import { AppUser } from '../types/stocktaking';
import {
  resetPasswordByEmail,
  signInWithEmail,
  signInWithGooglePopup,
} from '../utils/firebase';
import { BrandLogo } from './BrandLogo';

interface LoginScreenProps {
  strings: StocktakingStrings['login'];
  appName: string;
  users: AppUser[];
  pairedCloudEmail?: string | null;
  onUnlinkCloud?: () => void;
  externalAuthError?: string;
  onClearExternalAuthError?: () => void;
  onLogin: (user: AppUser) => void;
}

type AuthModeTab = 'email' | 'username';
type EmailSubView = 'signin' | 'forgot';

function extractFirebaseErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code: unknown }).code);
  }
  return '';
}

function GoogleIcon() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.08.73-2.46 1.16-4.23 1.16-3.26 0-6.02-2.2-7-5.16H1.01v3.14C3.05 21.18 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5 13.99A7.2 7.2 0 0 1 4.62 12c0-.69.12-1.36.38-1.99V6.87H1.01A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.01 5.13l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.01 6.87L5 10.01c.98-2.96 3.74-5.26 7-5.26Z"
      />
    </svg>
  );
}

export function LoginScreen({
  strings,
  appName,
  users,
  pairedCloudEmail,
  onUnlinkCloud,
  externalAuthError,
  onClearExternalAuthError,
  onLogin,
}: LoginScreenProps) {
  const [authTab, setAuthTab] = useState<AuthModeTab>('email');
  const [emailView, setEmailView] = useState<EmailSubView>('signin');

  // Email & Password / Forgot Password State
  const [email, setEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [showEmailPass, setShowEmailPass] = useState(false);
  const [forgotSentTo, setForgotSentTo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Username & PIN State
  const [username, setUsername] = useState('');
  const [pinPassword, setPinPassword] = useState('');
  const [showPinPass, setShowPinPass] = useState(false);

  const [error, setError] = useState('');

  // Owner Secret Code Modal State
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [ownerCode, setOwnerCode] = useState('');
  const [showOwnerCode, setShowOwnerCode] = useState(false);
  const [ownerError, setOwnerError] = useState('');

  const clearErrors = () => {
    setError('');
    onClearExternalAuthError?.();
  };

  const mapFirebaseError = (err: unknown): string => {
    const code = extractFirebaseErrorCode(err);
    switch (code) {
      case 'auth/operation-not-allowed':
        return strings.providerDisabledError;
      case 'auth/invalid-email':
      case 'auth/missing-email':
        return strings.emailRequiredError;
      case 'auth/weak-password':
        return strings.weakPasswordError;
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return strings.invalidCredentialsError;
      case 'auth/user-disabled':
        return strings.suspendedError;
      default:
        return err instanceof Error && err.message
          ? err.message
          : strings.invalidCredentialsError;
    }
  };

  const handleEmailSignIn = async (event: FormEvent) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError(strings.emailRequiredError);
      return;
    }
    if (!emailPassword) {
      setError(strings.invalidCredentialsError);
      return;
    }

    clearErrors();
    setIsSubmitting(true);
    try {
      await signInWithEmail(cleanEmail, emailPassword);
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError(strings.emailRequiredError);
      return;
    }

    clearErrors();
    setForgotSentTo('');
    setIsSubmitting(true);
    try {
      await resetPasswordByEmail(cleanEmail);
      setForgotSentTo(cleanEmail);
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    clearErrors();
    setOwnerError('');
    setIsSubmitting(true);
    try {
      await signInWithGooglePopup();
      setOwnerModalOpen(false);
    } catch (err) {
      const code = extractFirebaseErrorCode(err);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      const msg = mapFirebaseError(err);
      if (ownerModalOpen) {
        setOwnerError(msg);
      } else {
        setError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUsernameSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = username.trim().toLowerCase();
    const cleanPass = pinPassword.trim();

    if (!cleanName || !cleanPass) {
      setError(strings.invalidCredentialsError);
      return;
    }

    const matched = users.find(
      (u) => u.name.trim().toLowerCase() === cleanName && u.pin === cleanPass
    );

    if (!matched) {
      setError(strings.invalidCredentialsError);
      return;
    }

    if (!matched.isActive) {
      setError(strings.suspendedError);
      return;
    }

    setError('');
    setPinPassword('');
    onLogin(matched);
  };

  const handleOwnerSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanCode = ownerCode.trim();
    if (!cleanCode) {
      setOwnerError(strings.ownerInvalidCodeError);
      return;
    }

    const matchedOwner = users.find(
      (u) => u.role === 'owner' && u.isActive && u.pin === cleanCode
    );

    if (!matchedOwner) {
      setOwnerError(strings.ownerInvalidCodeError);
      return;
    }

    setOwnerError('');
    setOwnerCode('');
    setOwnerModalOpen(false);
    onLogin(matchedOwner);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-between p-4 sm:p-6">
      {/* Top Corner Owner Access Button */}
      <div className="max-w-6xl w-full mx-auto flex justify-end">
        <button
          type="button"
          onClick={() => {
            setOwnerCode('');
            setOwnerError('');
            setShowOwnerCode(false);
            setOwnerModalOpen(true);
          }}
          className="min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-bold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-900 dark:text-neutral-100 hover:border-[#F75D08] dark:hover:border-[#FE8F45] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
        >
          <ShieldCheck
            className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0"
            aria-hidden="true"
          />
          <span>{strings.ownerButton}</span>
        </button>
      </div>

      {/* Centered Clean Login Card */}
      <div className="flex-1 flex items-center justify-center py-6">
        <div className="w-full max-w-md bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col items-center text-center gap-3">
            <BrandLogo alt={appName} size="md" />
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white">
                {authTab === 'email' && emailView === 'forgot'
                  ? strings.forgotTitle
                  : strings.title}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1.5 leading-relaxed">
                {authTab === 'email' && emailView === 'forgot'
                  ? strings.forgotSubtitle
                  : strings.subtitle}
              </p>
            </div>
          </div>

          {pairedCloudEmail && (
            <div className="p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center justify-between gap-2 text-[11px] font-medium text-emerald-900 dark:text-emerald-200">
              <span className="truncate">{strings.cloudPairedNotice(pairedCloudEmail)}</span>
              {onUnlinkCloud && (
                <button
                  type="button"
                  onClick={onUnlinkCloud}
                  className="shrink-0 underline font-bold hover:text-emerald-700 dark:hover:text-white cursor-pointer"
                >
                  {strings.unlinkCloudBtn}
                </button>
              )}
            </div>
          )}

          {/* Auth Mode Switcher (Email/Password vs Counter Username/Code) */}
          {!(authTab === 'email' && emailView === 'forgot') && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-100 dark:bg-[#0A0A0A] border border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('email');
                  clearErrors();
                  setForgotSentTo('');
                }}
                className={`min-h-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  authTab === 'email'
                    ? 'bg-white dark:bg-[#F75D08] text-neutral-950 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{strings.modeEmailTab}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthTab('username');
                  clearErrors();
                }}
                className={`min-h-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  authTab === 'username'
                    ? 'bg-white dark:bg-[#F75D08] text-neutral-950 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{strings.modeUsernameTab}</span>
              </button>
            </div>
          )}

          {(error || externalAuthError) && (
            <div
              role="alert"
              className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200 text-center leading-relaxed"
            >
              {error || externalAuthError}
            </div>
          )}

          {/* MODE 1: EMAIL & PASSWORD + FORGOT PASSWORD + GOOGLE */}
          {authTab === 'email' && emailView === 'signin' && (
            <div className="space-y-4">
              <form onSubmit={handleEmailSignIn} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5"
                  >
                    {strings.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearErrors();
                      }}
                      placeholder={strings.emailPlaceholder}
                      className="w-full h-12 ps-10 pe-4 text-sm sm:text-base rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="login-email-password"
                      className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200"
                    >
                      {strings.passwordLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailView('forgot');
                        clearErrors();
                        setForgotSentTo('');
                      }}
                      className="text-xs font-bold text-[#C84600] dark:text-[#FE8F45] hover:underline cursor-pointer"
                    >
                      {strings.forgotPasswordLink}
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="login-email-password"
                      type={showEmailPass ? 'text' : 'password'}
                      autoComplete="current-password"
                      dir="ltr"
                      value={emailPassword}
                      onChange={(e) => {
                        setEmailPassword(e.target.value);
                        clearErrors();
                      }}
                      placeholder={strings.passwordPlaceholder}
                      className="w-full h-12 ps-10 pe-11 text-sm sm:text-base rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEmailPass((prev) => !prev)}
                      aria-label="Toggle password visibility"
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                    >
                      {showEmailPass ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] px-6 rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 text-sm sm:text-base font-bold transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
                >
                  {strings.submitButton}
                </button>
              </form>

              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[46px] px-4 inline-flex items-center justify-center gap-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0A0A0A] hover:border-[#F75D08] text-neutral-900 dark:text-neutral-100 text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <GoogleIcon />
                  <span>{strings.googleButton}</span>
                </button>
                <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 text-center leading-relaxed">
                  {strings.privateAppHint}
                </p>
              </div>
            </div>
          )}

          {/* FORGOT PASSWORD VIEW */}
          {authTab === 'email' && emailView === 'forgot' && (
            <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
              {forgotSentTo && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200 leading-relaxed text-center"
                >
                  {strings.forgotSentMessage(forgotSentTo)}
                </div>
              )}

              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5"
                >
                  {strings.emailLabel}
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    dir="ltr"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    placeholder={strings.emailPlaceholder}
                    className="w-full h-12 ps-10 pe-4 text-sm sm:text-base rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] px-6 rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 text-sm sm:text-base font-bold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {strings.forgotSubmitButton}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmailView('signin');
                  setError('');
                  setForgotSentTo('');
                }}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                <span>{strings.backToLogin}</span>
              </button>
            </form>
          )}

          {/* MODE 2: USERNAME & PIN CODE (COUNTER) */}
          {authTab === 'username' && (
            <form onSubmit={handleUsernameSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5"
                >
                  {strings.usernameLabel}
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    autoFocus
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setError('');
                    }}
                    placeholder={strings.usernamePlaceholder}
                    className="w-full h-12 ps-10 pe-4 text-sm sm:text-base rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5"
                >
                  {strings.passwordLabel}
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPinPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    dir="ltr"
                    value={pinPassword}
                    onChange={(e) => {
                      setPinPassword(e.target.value);
                      setError('');
                    }}
                    placeholder={strings.passwordPlaceholder}
                    className="w-full h-12 ps-10 pe-11 text-sm sm:text-base font-mono rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPinPass((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showPinPass ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-6 rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 text-sm sm:text-base font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
              >
                {strings.submitButton}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="h-4" aria-hidden="true" />

      {/* Dedicated Owner Secret Code Modal */}
      {ownerModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-login-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#F75D08]/10 border border-[#F75D08]/25 flex items-center justify-center shrink-0">
                  <ShieldCheck
                    className="w-5 h-5 text-[#C84600] dark:text-[#FE8F45]"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h3
                    id="owner-login-title"
                    className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white"
                  >
                    {strings.ownerModalTitle}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                    {strings.ownerModalSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOwnerModalOpen(false)}
                aria-label={strings.cancel}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleOwnerSubmit} noValidate className="space-y-4">
              {ownerError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200 text-center"
                >
                  {ownerError}
                </div>
              )}

              <div>
                <label
                  htmlFor="owner-secret-code"
                  className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5"
                >
                  {strings.ownerCodeLabel}
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="owner-secret-code"
                    type={showOwnerCode ? 'text' : 'password'}
                    autoFocus
                    dir="ltr"
                    value={ownerCode}
                    onChange={(e) => {
                      setOwnerCode(e.target.value);
                      setOwnerError('');
                    }}
                    placeholder={strings.ownerCodePlaceholder}
                    className="w-full h-12 ps-10 pe-11 text-base font-mono rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOwnerCode((prev) => !prev)}
                    aria-label="Toggle Owner code visibility"
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showOwnerCode ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mt-1.5">
                  {strings.ownerDefaultCodeNote}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setOwnerModalOpen(false)}
                  className="min-h-[44px] px-4 text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer"
                >
                  {strings.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-5 text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 cursor-pointer"
                >
                  {strings.ownerSubmitButton}
                </button>
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0A0A0A] hover:border-[#F75D08] text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <GoogleIcon />
                  <span>{strings.googleButton}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
