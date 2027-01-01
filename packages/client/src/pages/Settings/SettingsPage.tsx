import {
  Camera,
  Check,
  ChefHat,
  KeyRound,
  Languages,
  LoaderCircle,
  Mail,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import ApiKeysPanel from "./ApiKeysPanel";
import AccountDataPanel from "./AccountDataPanel";
import { updateMyProfile } from "../../api/me.api";
import { COUNTRIES } from "../../data/countries";
import { uploadAvatar } from "../../api/uploads.api";
import { useAuth } from "../../hooks/useAuth";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { useTheme } from "../../hooks/useTheme";
import { translations } from "../../i18n";

type SettingsTab =
  | "profile"
  | "password"
  | "email"
  | "preferences"
  | "account"
  | "chef"
  | "api";

function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const t = translations[language].settings;
  const nav = translations[language].settingsNav;
  const apiKeysText = translations[language].apiKeys;

  useDocumentTitle(t.docTitle);

  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<SettingsTab>("profile");

  const [name, setName] = useState(user?.name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [photo, setPhoto] = useState(user?.profile_image ?? "");
  const [country, setCountry] = useState(user?.country ?? "");

  const [isUploading, setIsUploading] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    setName(user?.name ?? "");
    setBio(user?.bio ?? "");
    setPhoto(user?.profile_image ?? "");
    setCountry(user?.country ?? "");
  }, [user?.name, user?.bio, user?.profile_image, user?.country]);

  if (!user) return null;

  const isChef = user.role === "chef";

  const handlePhotoChange = async (file: File | undefined) => {
    if (!file) return;

    setIsUploading(true);
    setProfileError("");

    try {
      const url = await uploadAvatar(file);
      setPhoto(url);
    } catch {
      setProfileError(t.uploadFailed);
    } finally {
      setIsUploading(false);

      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setProfileError(t.nameRequired);
      setProfileMessage("");

      return;
    }

    setIsSavingProfile(true);
    setProfileError("");
    setProfileMessage("");

    try {
      const updated = await updateMyProfile({
        name: trimmedName,
        bio: bio.trim(),
        profile_image: photo.trim(),
        country: country || null,
      });

      updateUser(updated);
      setProfileMessage(t.profileSaved);
    } catch (error) {
      setProfileError(
        error instanceof Error && error.message
          ? error.message
          : t.genericError,
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setPasswordError("");
    setPasswordMessage("");

    if (!currentPassword) {
      setPasswordError(t.currentPasswordRequired);

      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(t.newPasswordShort);

      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(t.passwordsDiffer);

      return;
    }

    setIsSavingPassword(true);

    try {
      await updateMyProfile({ currentPassword, newPassword });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage(t.passwordSaved);
    } catch (error) {
      setPasswordError(
        error instanceof Error && error.message
          ? error.message
          : t.genericError,
      );
    } finally {
      setIsSavingPassword(false);
    }
  };

  const inputClass =
    "w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:focus:border-orange-500";
  const labelClass =
    "mb-2.5 block text-sm font-semibold text-stone-800 dark:text-stone-200";
  const cardClass =
    "rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8";

  const groups: {
    title: string;
    items: { id: SettingsTab; label: string; icon: typeof UserRound }[];
  }[] = [
    {
      title: nav.accountGroup,
      items: [
        { id: "profile", label: nav.profileTab, icon: UserRound },
        { id: "password", label: nav.passwordTab, icon: ShieldCheck },
        { id: "email", label: nav.emailTab, icon: Mail },
      ],
    },
    {
      title: nav.preferencesGroup,
      items: [
        { id: "preferences", label: nav.preferencesTab, icon: Languages },
      ],
    },
    {
      title: apiKeysText.group,
      items: [{ id: "api", label: apiKeysText.tab, icon: KeyRound }],
    },
    {
      title: nav.dataGroup,
      items: [{ id: "account", label: nav.accountDataTab, icon: Trash2 }],
    },
  ];

  if (isChef) {
    groups.push({
      title: nav.chefGroup,
      items: [{ id: "chef", label: nav.chefTab, icon: ChefHat }],
    });
  }

  const tabButtonClass = (id: SettingsTab) =>
    `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
      tab === id
        ? "bg-orange-700 text-white shadow-lg shadow-orange-700/20"
        : "text-stone-600 hover:bg-orange-50 hover:text-orange-700 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-orange-400"
    }`;

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
      <div className="page-container py-10 sm:py-14">
        <div className="mb-8">
          <span className="inline-flex rounded-full bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400">
            {t.signedInAs}: {user.email}
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
            {t.title}
          </h1>

          <p className="mt-3 max-w-2xl text-stone-600 dark:text-stone-400">
            {t.subtitle}
          </p>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
          <aside className="w-full shrink-0 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:w-[280px] lg:p-6">
            <div className="space-y-7">
              {groups.map((group) => (
                <div key={group.title}>
                  <h2 className="mb-3 px-1 text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-stone-400">
                    {group.title}
                  </h2>

                  <ul className="space-y-1.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;

                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => setTab(item.id)}
                            aria-current={tab === item.id ? "page" : undefined}
                            className={tabButtonClass(item.id)}
                          >
                            <Icon size={18} />
                            <span>{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </aside>

          <section className={`min-h-[420px] flex-1 ${cardClass}`}>
            {tab === "profile" && (
              <>
                <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                  {t.profileTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {t.profileSubtitle}
                </p>

                <form className="mt-6 space-y-5" onSubmit={handleProfileSubmit}>
                  <div>
                    <span className={labelClass}>{t.photo}</span>

                    <div className="flex items-center gap-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-500/10 text-orange-600 dark:bg-orange-400/10 dark:text-orange-400">
                        {photo ? (
                          <img
                            src={photo}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UserRound size={30} strokeWidth={2} />
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <input
                          ref={fileRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          id="settings-photo"
                          onChange={(event) =>
                            void handlePhotoChange(event.target.files?.[0])
                          }
                        />

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => fileRef.current?.click()}
                            disabled={isUploading}
                            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
                          >
                            {isUploading ? (
                              <LoaderCircle size={16} className="animate-spin" />
                            ) : (
                              <Camera size={16} />
                            )}
                            {isUploading ? t.uploading : t.uploadPhoto}
                          </button>

                          {photo && (
                            <button
                              type="button"
                              onClick={() => setPhoto("")}
                              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-stone-500 transition hover:text-red-600 dark:text-stone-400 dark:hover:text-red-400"
                            >
                              {t.removePhoto}
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {t.photoHint}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="settings-name" className={labelClass}>
                      {t.name}
                    </label>

                    <input
                      id="settings-name"
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder={t.namePlaceholder}
                      autoComplete="name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-country" className={labelClass}>
                      {nav.countryLabel}
                    </label>

                    <select
                      id="settings-country"
                      value={country}
                      onChange={(event) => setCountry(event.target.value)}
                      className={inputClass}
                    >
                      <option value="">{nav.countryUnset}</option>

                      {COUNTRIES.map((option) => (
                        <option key={option.code} value={option.code}>
                          {option.name}
                        </option>
                      ))}
                    </select>

                    <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      {nav.countryHint}
                    </p>
                  </div>

                  <div>
                    <label htmlFor="settings-bio" className={labelClass}>
                      {t.bio}
                    </label>

                    <textarea
                      id="settings-bio"
                      value={bio}
                      onChange={(event) => setBio(event.target.value)}
                      placeholder={t.bioPlaceholder}
                      rows={4}
                      maxLength={500}
                      className={`${inputClass} resize-none`}
                    />

                    <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      {t.bioHint}
                    </p>
                  </div>

                  {profileError && (
                    <p
                      role="alert"
                      className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                    >
                      {profileError}
                    </p>
                  )}

                  {profileMessage && (
                    <p
                      role="status"
                      className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                    >
                      <Check size={16} />
                      {profileMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="inline-flex items-center gap-2 rounded-2xl bg-orange-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-orange-800 disabled:opacity-70"
                  >
                    {isSavingProfile && (
                      <LoaderCircle size={16} className="animate-spin" />
                    )}
                    {isSavingProfile ? t.savingProfile : t.saveProfile}
                  </button>
                </form>
              </>
            )}

            {tab === "password" && (
              <>
                <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                  {t.passwordTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {t.passwordSubtitle}
                </p>

                <form
                  className="mt-6 max-w-md space-y-5"
                  onSubmit={handlePasswordSubmit}
                >
                  <div>
                    <label htmlFor="settings-current" className={labelClass}>
                      {t.currentPassword}
                    </label>

                    <input
                      id="settings-current"
                      type="password"
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      placeholder={t.currentPasswordPlaceholder}
                      autoComplete="current-password"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-new" className={labelClass}>
                      {t.newPassword}
                    </label>

                    <input
                      id="settings-new"
                      type="password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder={t.newPasswordPlaceholder}
                      autoComplete="new-password"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="settings-confirm" className={labelClass}>
                      {t.confirmPassword}
                    </label>

                    <input
                      id="settings-confirm"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      placeholder={t.confirmPasswordPlaceholder}
                      autoComplete="new-password"
                      className={inputClass}
                    />
                  </div>

                  {passwordError && (
                    <p
                      role="alert"
                      className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                    >
                      {passwordError}
                    </p>
                  )}

                  {passwordMessage && (
                    <p
                      role="status"
                      className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                    >
                      <Check size={16} />
                      {passwordMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSavingPassword}
                    className="inline-flex items-center gap-2 rounded-2xl border border-stone-300 px-6 py-3 text-sm font-bold text-stone-800 transition hover:border-orange-400 hover:text-orange-700 disabled:opacity-70 dark:border-stone-700 dark:text-stone-100 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
                  >
                    {isSavingPassword && (
                      <LoaderCircle size={16} className="animate-spin" />
                    )}
                    {isSavingPassword ? t.savingPassword : t.savePassword}
                  </button>
                </form>
              </>
            )}

            {tab === "email" && (
              <>
                <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                  {nav.emailTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {nav.emailSubtitle}
                </p>

                <div className="mt-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 dark:border-stone-700 dark:bg-stone-950">
                    <Mail size={18} className="text-orange-600" />

                    <span className="text-sm font-semibold text-stone-900 dark:text-white">
                      {user.email}
                    </span>
                  </div>

                  <p className="text-sm text-stone-600 dark:text-stone-400">
                    {nav.emailUnverifiedHint}
                  </p>

                  <p className="text-sm text-stone-600 dark:text-stone-400">
                    {nav.emailChangeHint}
                  </p>
                </div>
              </>
            )}

            {tab === "preferences" && (
              <>
                <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                  {nav.preferencesTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {nav.preferencesSubtitle}
                </p>

                <div className="mt-6 space-y-6">
                  <div>
                    <span className={labelClass}>{nav.languageLabel}</span>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setLanguage("en")}
                        className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                          language === "en"
                            ? "border-orange-600 bg-orange-700 text-white"
                            : "border-stone-200 text-stone-700 hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
                        }`}
                      >
                        {nav.languageEnglish}
                      </button>

                      <button
                        type="button"
                        onClick={() => setLanguage("ar")}
                        className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                          language === "ar"
                            ? "border-orange-600 bg-orange-700 text-white"
                            : "border-stone-200 text-stone-700 hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
                        }`}
                      >
                        {nav.languageArabic}
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className={labelClass}>{nav.themeLabel}</span>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (theme !== "light") toggleTheme();
                        }}
                        className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                          theme === "light"
                            ? "border-orange-600 bg-orange-700 text-white"
                            : "border-stone-200 text-stone-700 hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
                        }`}
                      >
                        {nav.themeLight}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (theme !== "dark") toggleTheme();
                        }}
                        className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                          theme === "dark"
                            ? "border-orange-600 bg-orange-700 text-white"
                            : "border-stone-200 text-stone-700 hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
                        }`}
                      >
                        {nav.themeDark}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === "account" && <AccountDataPanel />}

            {tab === "api" && <ApiKeysPanel />}

            {tab === "chef" && isChef && (
              <>
                <h2 className="text-lg font-bold text-stone-950 dark:text-white">
                  {nav.chefTitle}
                </h2>

                <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                  {nav.chefSubtitle}
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/chef/recipes"
                    className="inline-flex items-center gap-2 rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
                  >
                    <ChefHat size={16} />
                    {nav.chefOpenRecipes}
                  </Link>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
