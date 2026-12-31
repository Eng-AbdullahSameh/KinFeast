import { Check, Copy, KeyRound, LoaderCircle, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import {
  createMyApiKey,
  getMyApiKeys,
  revokeMyApiKey,
  type ApiKey,
} from "../../api/apiKeys.api";
import { useLanguage } from "../../hooks/useLanguage";
import { translations } from "../../i18n";
import { formatCount } from "../../utils/formatCount";

const formatDate = (value: string | null, language: string): string => {
  if (!value) return "";

  const locale = language === "ar" ? "ar-EG-u-nu-latn" : "en-GB";

  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
    new Date(value),
  );
};

function ApiKeysPanel() {
  const { language } = useLanguage();
  const t = translations[language].apiKeys;

  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [name, setName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getMyApiKeys()
      .then((loaded) => {
        if (active) setKeys(loaded);
      })
      .catch(() => {
        if (active) setError(t.loadFailed);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t.loadFailed]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = name.trim();

    if (!trimmed) {
      setError(t.nameRequired);

      return;
    }

    setIsCreating(true);
    setError("");
    setCopied(false);

    try {
      const created = await createMyApiKey(trimmed);

      setKeys((current) => [created.apiKey, ...current]);
      setCreatedKey(created.key);
      setName("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.createFailed);
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!createdKey) return;

    try {
      await navigator.clipboard.writeText(createdKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleRevoke = async (id: string) => {
    setRevokingId(id);
    setError("");

    try {
      await revokeMyApiKey(id);

      setKeys((current) =>
        current.map((key) =>
          key.id === id
            ? { ...key, revoked_at: new Date().toISOString() }
            : key,
        ),
      );
      setConfirmingId(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t.revokeFailed);
    } finally {
      setRevokingId(null);
    }
  };

  const inputClass =
    "w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:focus:border-orange-500";
  const labelClass =
    "mb-2.5 block text-sm font-semibold text-stone-800 dark:text-stone-200";
  const primaryButton =
    "inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-60";
  const secondaryButton =
    "inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-stone-400 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-500 dark:hover:text-white";

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-stone-950 dark:text-white">
            {t.title}
          </h2>

          <p className="mt-2 max-w-2xl text-sm text-stone-500 dark:text-stone-400">
            {t.subtitle}
          </p>
        </div>

        <Link to="/developers" className={secondaryButton}>
          {t.docsButton}
        </Link>
      </div>

      <form onSubmit={handleCreate} className="mt-7">
        <h3 className="text-sm font-bold uppercase tracking-wide text-stone-600 dark:text-stone-400">
          {t.createTitle}
        </h3>

        <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
          {t.createSubtitle}
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="api-key-name" className={labelClass}>
              {t.nameLabel}
            </label>

            <input
              id="api-key-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t.namePlaceholder}
              maxLength={60}
              className={inputClass}
            />
          </div>

          <button type="submit" disabled={isCreating} className={primaryButton}>
            {isCreating ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <KeyRound size={16} />
            )}
            {isCreating ? t.creating : t.createButton}
          </button>
        </div>
      </form>

      {createdKey && (
        <div className="mt-5 rounded-2xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-900/60 dark:bg-orange-950/40">
          <p className="text-sm font-bold text-orange-900 dark:text-orange-200">
            {t.createdTitle}
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 overflow-x-auto rounded-xl bg-white px-3 py-2.5 font-mono text-sm text-stone-900 dark:bg-stone-950 dark:text-stone-100">
              {createdKey}
            </code>

            <button
              type="button"
              onClick={handleCopy}
              className={secondaryButton}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? t.copied : t.copy}
            </button>
          </div>

          <p className="mt-3 text-xs font-medium text-orange-900/80 dark:text-orange-200/80">
            {t.createdWarning}
          </p>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <h3 className="mt-8 text-sm font-bold uppercase tracking-wide text-stone-600 dark:text-stone-400">
        {t.listTitle}
      </h3>

      {isLoading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
          <LoaderCircle size={16} className="animate-spin" />
          <span aria-hidden="true">...</span>
        </div>
      ) : keys.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-stone-300 px-4 py-6 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
          {t.empty}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {keys.map((key) => {
            const revoked = Boolean(key.revoked_at);
            const percent = Math.min(
              100,
              Math.round((key.used_today / Math.max(1, key.daily_limit)) * 100),
            );

            return (
              <li
                key={key.id}
                className="rounded-2xl border border-stone-200 p-4 dark:border-stone-700"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-bold text-stone-900 dark:text-white">
                      <span className="truncate">{key.name}</span>

                      {revoked && (
                        <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-700 dark:bg-stone-700 dark:text-stone-200">
                          {t.revokedBadge}
                        </span>
                      )}
                    </p>

                    <p className="mt-1 font-mono text-sm text-stone-600 dark:text-stone-300">
                      {key.key_prefix}
                      <span aria-hidden="true">...</span>
                    </p>

                    <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      {t.createdColumn}: {formatDate(key.created_at, language)}
                      {" · "}
                      {t.lastUsedColumn}:{" "}
                      {key.last_used_at
                        ? formatDate(key.last_used_at, language)
                        : t.never}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {!revoked &&
                      (confirmingId === key.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRevoke(key.id)}
                            disabled={revokingId === key.id}
                            className="inline-flex items-center gap-2 rounded-2xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-60"
                          >
                            {revokingId === key.id ? (
                              <LoaderCircle size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                            {t.revokeConfirm}
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmingId(null)}
                            className={secondaryButton}
                          >
                            {t.cancel}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(key.id)}
                          className={secondaryButton}
                        >
                          <Trash2 size={16} />
                          {t.revoke}
                        </button>
                      ))}
                  </div>
                </div>

                {!revoked && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-stone-600 dark:text-stone-400">
                      <span>{t.usageColumn}</span>
                      <span>
                        {formatCount(key.used_today)} / {formatCount(key.daily_limit)}
                      </span>
                    </div>

                    <div
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700"
                      role="presentation"
                    >
                      <div
                        className={`h-full rounded-full ${
                          percent >= 100 ? "bg-red-600" : "bg-orange-600"
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 rounded-2xl bg-stone-100 px-4 py-3 text-xs leading-relaxed text-stone-600 dark:bg-stone-800 dark:text-stone-300">
        {t.limitNote}
      </p>
    </div>
  );
}

export default ApiKeysPanel;
