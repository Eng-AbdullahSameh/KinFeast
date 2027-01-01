import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useLanguage } from "../../hooks/useLanguage";
import { docsChrome } from "./chrome";

export function CodeBlock({
  code,
  label,
}: {
  code: string;
  label?: string;
}) {
  const { language } = useLanguage();
  const t = docsChrome[language];
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <figure className="mt-4 overflow-hidden rounded-2xl border border-stone-800 bg-stone-950">
      <div className="flex items-center justify-between gap-3 border-b border-stone-800 px-4 py-2">
        <figcaption className="font-mono text-xs font-semibold uppercase tracking-wide text-stone-400">
          {label ?? "shell"}
        </figcaption>

        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-stone-300 transition hover:bg-stone-800 hover:text-white"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? t.copied : t.copy}
        </button>
      </div>

      {/* tabIndex so a keyboard user can reach the box and scroll it with
          the arrow keys instead of being stuck at the edge of the code. */}
      <pre
        dir="ltr"
        tabIndex={0}
        className="overflow-x-auto px-4 py-3 text-left font-mono text-[13px] leading-relaxed text-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange-400"
      >
        <code>{code}</code>
      </pre>
    </figure>
  );
}

export function DocPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className="min-w-0">
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-wide text-orange-700 dark:text-orange-400">
          {eyebrow}
        </p>
      )}

      <h1 className="mt-2 text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
        {title}
      </h1>

      {intro && (
        <div className="mt-4 max-w-3xl text-[15px] leading-relaxed text-stone-600 dark:text-stone-300">
          {intro}
        </div>
      )}

      <div className="mt-8 space-y-8">{children}</div>
    </article>
  );
}

export function Section({
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id}>
      <h2 className="text-xl font-bold text-stone-950 dark:text-white">
        {title}
      </h2>

      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-stone-600 dark:text-stone-300">
        {children}
      </div>
    </section>
  );
}

export function Note({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "warn";
}) {
  return (
    <div
      className={
        tone === "warn"
          ? "rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm leading-relaxed text-orange-900 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-200"
          : "rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm leading-relaxed text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
      }
    >
      {children}
    </div>
  );
}

export function DataTable({
  head,
  rows,
}: {
  head: string[];
  rows: ReactNode[][];
}) {
  return (
    <div
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-stone-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange-400 dark:border-stone-700"
    >
      <table className="w-full min-w-[560px] border-collapse text-start text-sm">
        <thead className="bg-stone-100 dark:bg-stone-800">
          <tr>
            {head.map((cell) => (
              <th
                key={cell}
                scope="col"
                className="px-4 py-2.5 text-start text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-stone-300"
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr
              key={index}
              className="border-t border-stone-200 align-top dark:border-stone-700"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className="px-4 py-3 text-stone-700 dark:text-stone-300"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Mono({ children }: { children: ReactNode }) {
  return (
    <code
      dir="ltr"
      className="rounded-md bg-stone-100 px-1.5 py-0.5 font-mono text-[13px] text-stone-900 dark:bg-stone-800 dark:text-stone-100"
    >
      {children}
    </code>
  );
}
