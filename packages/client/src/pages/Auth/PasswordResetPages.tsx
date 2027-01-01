import { CheckCircle2, LoaderCircle, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  confirmEmailAddress,
  requestPasswordReset,
  submitPasswordReset,
} from "../../api/auth.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";

const inputClass =
  "w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:focus:border-orange-500";
const labelClass =
  "mb-2.5 block text-sm font-semibold text-stone-800 dark:text-stone-200";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-start justify-center bg-stone-50 px-4 py-14 dark:bg-stone-950">
      <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-7 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-9">
        {children}
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { language } = useLanguage();
  const t = translations[language].passwordReset;
  useDocumentTitle(t.forgotTitle);

  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t.invalidEmail);
      return;
    }

    setIsSending(true);

    try {
      const response = await requestPasswordReset(email.trim());
      setSent(response.success);
      if (!response.success) {
        setError(response.code === "EMAIL_NOT_CONFIGURED" ? t.notConfigured : t.sendFailed);
      }
    } catch {
      setError(t.sendFailed);
    } finally {
      setIsSending(false);
    }
  };

  if (sent) {
    return (
      <Shell>
        <CheckCircle2 size={32} className="text-emerald-600" />
        <h1 className="mt-4 text-2xl font-bold text-stone-950 dark:text-white">{t.sentTitle}</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600 dark:text-stone-300">{t.sentText}</p>
        <Link to="/login" className="mt-6 inline-flex rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white hover:bg-orange-800">
          {t.backToLogin}
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <form onSubmit={handleSubmit}>
        <h1 className="text-2xl font-bold text-stone-950 dark:text-white">{t.forgotTitle}</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600 dark:text-stone-300">{t.forgotSubtitle}</p>
        <div className="mt-6">
          <label htmlFor="forgot-email" className={labelClass}>{t.email}</label>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t.emailPlaceholder}
            autoComplete="email"
            className={inputClass}
          />
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isSending}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-700 px-5 py-3.5 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-70"
        >
          {isSending ? <LoaderCircle size={16} className="animate-spin" /> : <Mail size={16} />}
          {isSending ? t.sending : t.sendLink}
        </button>
      </form>
    </Shell>
  );
}

export function ResetPasswordPage() {
  const { language } = useLanguage();
  const t = {
    ...translations[language].passwordReset,
    ...translations[language].passwordResetMore,
  };
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  useDocumentTitle(t.resetTitle);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(token ? "" : t.missingToken);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError(t.passwordShort);
      return;
    }

    if (password !== confirm) {
      setError(t.passwordsDiffer);
      return;
    }

    setIsSaving(true);

    try {
      const response = await submitPasswordReset(token, password);
      setDone(response.success);
      if (!response.success) setError(t.resetFailed);
    } catch {
      setError(t.resetFailed);
    } finally {
      setIsSaving(false);
    }
  };

  if (done) {
    return (
      <Shell>
        <CheckCircle2 size={32} className="text-emerald-600" />
        <h1 className="mt-4 text-2xl font-bold text-stone-950 dark:text-white">{t.resetDoneTitle}</h1>
        <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">{t.resetDoneText}</p>
        <Link to="/login" className="mt-6 inline-flex rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white hover:bg-orange-800">
          {t.signIn}
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <form onSubmit={handleSubmit}>
        <h1 className="text-2xl font-bold text-stone-950 dark:text-white">{t.resetTitle}</h1>
        <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">{t.resetSubtitle}</p>
        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="reset-password" className={labelClass}>{t.newPassword}</label>
            <input id="reset-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className={inputClass} />
          </div>
          <div>
            <label htmlFor="reset-confirm" className={labelClass}>{t.confirmPassword}</label>
            <input id="reset-confirm" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" className={inputClass} />
          </div>
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}
        <button type="submit" disabled={isSaving || !token} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-700 px-5 py-3.5 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-70">
          {isSaving && <LoaderCircle size={16} className="animate-spin" />}
          {isSaving ? t.saving : t.savePassword}
        </button>
      </form>
    </Shell>
  );
}

export function VerifyEmailPage() {
  const { language } = useLanguage();
  const t = {
    ...translations[language].passwordReset,
    ...translations[language].passwordResetMore,
  };
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  useDocumentTitle(t.verifyDoneTitle);

  const [state, setState] = useState<"checking" | "done" | "failed">("checking");

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setState("failed");
      return;
    }

    confirmEmailAddress(token)
      .then((response) => {
        if (!cancelled) setState(response.success ? "done" : "failed");
      })
      .catch(() => {
        if (!cancelled) setState("failed");
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <Shell>
      {state === "checking" && (
        <p className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300">
          <LoaderCircle size={16} className="animate-spin" />
          {t.verifyChecking}
        </p>
      )}

      {state === "done" && (
        <>
          <CheckCircle2 size={32} className="text-emerald-600" />
          <h1 className="mt-4 text-2xl font-bold text-stone-950 dark:text-white">{t.verifyDoneTitle}</h1>
          <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">{t.verifyDoneText}</p>
          <Link to="/dashboard" className="mt-6 inline-flex rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white hover:bg-orange-800">
            {t.signIn}
          </Link>
        </>
      )}

      {state === "failed" && (
        <>
          <h1 className="text-2xl font-bold text-stone-950 dark:text-white">{t.verifyFailedTitle}</h1>
          <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">{t.verifyFailedText}</p>
          <Link to="/login" className="mt-6 inline-flex rounded-2xl border border-stone-300 px-5 py-3 text-sm font-bold text-stone-800 dark:border-stone-700 dark:text-stone-100">
            {t.signIn}
          </Link>
        </>
      )}
    </Shell>
  );
}
