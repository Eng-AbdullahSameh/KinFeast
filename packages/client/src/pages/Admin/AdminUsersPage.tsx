import {
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  UserRound,
  ChefHat,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  getAdminUsers,
  type AdminUser,
} from "../../api/admin.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useAdminText } from "../../i18n/admin";

const ROLE_LABELS = {
  user: "User",
  chef: "Chef",
  admin: "Admin",
} as const;

function formatDate(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function RoleIcon({ role }: { role: AdminUser["role"] }) {
  if (role === "chef") {
    return <ChefHat size={15} />;
  }

  if (role === "admin") {
    return <ShieldCheck size={15} />;
  }

  return <UserRound size={15} />;
}

function roleClasses(role: AdminUser["role"]) {
  if (role === "admin") {
    return "bg-purple-500/10 text-purple-700 dark:text-purple-300";
  }

  if (role === "chef") {
    return "bg-orange-500/10 text-orange-700 dark:text-orange-300";
  }

  return "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300";
}

function UserAvatar({ user }: { user: AdminUser }) {
  if (user.profile_image) {
    return (
      <img
        src={user.profile_image}
        alt=""
        className="h-11 w-11 rounded-full object-cover"
      />
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
      <UserRound size={19} />
    </div>
  );
}

function AdminUsersPage() {
  const t = useAdminText();
  useDocumentTitle(t("Users Controller"));

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<
    "" | AdminUser["role"]
  >("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  useEffect(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      const loadUsers = async () => {
        try {
          setIsLoading(true);
          setError(null);

          const result = await getAdminUsers({
            search,
            role: role || undefined,
            page,
            limit: 12,
          });

          setUsers(result.users);
          setPagination(result.pagination);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load users.",
          );
        } finally {
          setIsLoading(false);
        }
      };

      void loadUsers();
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [search, role, page]);

  const handleSearchChange = (
    value: string,
  ) => {
    setSearch(value);
    setPage(1);
  };

  const handleRoleChange = (
    value: "" | AdminUser["role"],
  ) => {
    setRole(value);
    setPage(1);
  };

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
      <div className="page-container py-8 sm:py-10 lg:py-12">
        {/* Header */}
        <section className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-300">
            <ShieldCheck size={14} />
            {t("User management")}
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
            {t("Users")}
          </h1>

          <p className="mt-2 max-w-2xl text-stone-600 dark:text-stone-400">
            {t("Browse and manage the people who make up the KinFeast community.")}
          </p>
        </section>

        {/* Filters */}
        <section className="mb-6 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-5">
          <div className="grid gap-3 md:grid-cols-[1fr_220px]">
            <label className="relative block">
              <span className="sr-only">
                {t("Search users")}
              </span>

              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  handleSearchChange(event.target.value)
                }
                placeholder={t("Search by name or email...")}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-3 pl-11 pr-4 text-sm text-stone-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
              />
            </label>

            <label>
              <span className="sr-only">
                {t("Filter by role")}
              </span>

              <select
                value={role}
                onChange={(event) =>
                  handleRoleChange(
                    event.target.value as "" | AdminUser["role"],
                  )
                }
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white"
              >
                <option value="">{t("All roles")}</option>
                <option value="user">{t("Users")}</option>
                <option value="chef">{t("Chefs")}</option>
                <option value="admin">{t("Admins")}</option>
              </select>
            </label>
          </div>
        </section>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {/* User list */}
        <section className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
          {/* Desktop */}
          <div className="hidden md:block">
            <div className="grid grid-cols-[2fr_1.5fr_1fr_1fr_auto] border-b border-stone-200 bg-stone-50 px-6 py-4 text-xs font-bold uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400">
              <span>{t("User")}</span>
              <span>{t("Email")}</span>
              <span>{t("Role")}</span>
              <span>{t("Joined")}</span>
              <span className="sr-only">{t("Actions")}</span>
            </div>

            {isLoading ? (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-[2fr_1.5fr_1fr_1fr] items-center gap-4 px-6 py-5"
                  >
                    <div className="h-11 w-48 animate-pulse rounded-xl bg-stone-200 dark:bg-stone-800" />
                    <div className="h-5 w-40 animate-pulse rounded bg-stone-200 dark:bg-stone-800" />
                    <div className="h-7 w-20 animate-pulse rounded-full bg-stone-200 dark:bg-stone-800" />
                    <div className="h-5 w-24 animate-pulse rounded bg-stone-200 dark:bg-stone-800" />
                  </div>
                ))}
              </div>
            ) : users.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <UserRound
                  size={34}
                  className="mx-auto text-stone-400"
                />
                <p className="mt-3 font-semibold text-stone-900 dark:text-white">
                  {t("No users found")}
                </p>
                <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                  {t("Try changing your search or role filter.")}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {users.map((user) => (
                  <div
                    key={user.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedUser(user)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedUser(user);
                      }
                    }}
                    aria-label={`Open ${user.name}`}
                    className="grid cursor-pointer grid-cols-[2fr_1.5fr_1fr_1fr_auto] items-center gap-4 px-6 py-5 text-start transition hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange-500 dark:hover:bg-stone-800/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar user={user} />

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-stone-950 dark:text-white">
                          {user.name}
                        </p>

                        <p className="truncate text-sm text-stone-500 dark:text-stone-400">
                          {user.bio || "No bio added"}
                        </p>
                      </div>
                    </div>

                    <p className="truncate text-sm text-stone-600 dark:text-stone-300">
                      {user.email}
                    </p>

                    <span
                      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${roleClasses(user.role)}`}
                    >
                      <RoleIcon role={user.role} />
                      {t(ROLE_LABELS[user.role])}
                    </span>

                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      {formatDate(user.created_at)}
                    </p>

                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedUser(user);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
                    >
                      {t("Open")}
                      <ChevronRight size={14} className="rtl:-scale-x-100" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mobile */}
          <div className="md:hidden">
            {isLoading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-24 animate-pulse rounded-2xl bg-stone-200 dark:bg-stone-800"
                  />
                ))}
              </div>
            ) : users.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <UserRound
                  size={34}
                  className="mx-auto text-stone-400"
                />
                <p className="mt-3 font-semibold text-stone-900 dark:text-white">
                  {t("No users found")}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-stone-800">
                {users.map((user) => (
                  <article
                    key={user.id}
                    className="p-4"
                  >
                    <div className="flex items-start gap-3">
                      <UserAvatar user={user} />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate font-semibold text-stone-950 dark:text-white">
                            {user.name}
                          </h2>

                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${roleClasses(user.role)}`}
                          >
                            <RoleIcon role={user.role} />
                            {t(ROLE_LABELS[user.role])}
                          </span>
                        </div>

                        <p className="mt-1 truncate text-sm text-stone-500 dark:text-stone-400">
                          {user.email}
                        </p>

                        <p className="mt-2 text-xs text-stone-400 dark:text-stone-500">
                          Joined {formatDate(user.created_at)}
                        </p>

                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          className="mt-3 inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
                        >
                          {t("Open")}
                          <ChevronRight size={14} className="rtl:-scale-x-100" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Pagination */}
          {!isLoading && pagination.totalPages > 0 && (
            <div className="flex flex-col gap-3 border-t border-stone-200 px-4 py-4 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-sm text-stone-500 dark:text-stone-400">
                Showing{" "}
                <span className="font-semibold text-stone-700 dark:text-stone-200">
                  {(pagination.page - 1) * pagination.limit + 1}
                </span>
                {" – "}
                <span className="font-semibold text-stone-700 dark:text-stone-200">
                  {Math.min(
                    pagination.page * pagination.limit,
                    pagination.total,
                  )}
                </span>
                {" of "}
                <span className="font-semibold text-stone-700 dark:text-stone-200">
                  {pagination.total}
                </span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => current - 1)
                  }
                  disabled={pagination.page <= 1}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                >
                  <ChevronLeft size={16} />
                  {t("Previous")}
                </button>

                <span className="px-2 text-sm font-semibold text-stone-600 dark:text-stone-300">
                  {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => current + 1)
                  }
                  disabled={
                    pagination.page >= pagination.totalPages
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                >
                  {t("Next")}
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* One user, opened from a row. The API has no endpoint to change a role
          or suspend an account, so this stays a read-only record view. */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 p-4 backdrop-blur-sm sm:items-center"
          role="presentation"
          onClick={() => setSelectedUser(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-record-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl dark:border-stone-800 dark:bg-stone-900"
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-5 dark:border-stone-800">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar user={selectedUser} />

                <div className="min-w-0">
                  <h2
                    id="admin-user-record-title"
                    className="truncate text-lg font-bold text-stone-950 dark:text-white"
                  >
                    {selectedUser.name}
                  </h2>

                  <p className="truncate text-sm text-stone-500 dark:text-stone-400">
                    {selectedUser.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label={t("Close")}
                className="rounded-full p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <dl className="space-y-4 px-6 py-5">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-sm font-semibold text-stone-500 dark:text-stone-400">
                  {t("Role")}
                </dt>

                <dd>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${roleClasses(selectedUser.role)}`}
                  >
                    <RoleIcon role={selectedUser.role} />
                    {t(ROLE_LABELS[selectedUser.role])}
                  </span>
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-sm font-semibold text-stone-500 dark:text-stone-400">
                  {t("Joined")}
                </dt>

                <dd className="text-sm text-stone-700 dark:text-stone-200">
                  {formatDate(selectedUser.created_at)}
                </dd>
              </div>

              <div>
                <dt className="text-sm font-semibold text-stone-500 dark:text-stone-400">
                  {t("Bio")}
                </dt>

                <dd className="mt-1 whitespace-pre-wrap text-sm text-stone-700 dark:text-stone-200">
                  {selectedUser.bio || "No bio added"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminUsersPage;