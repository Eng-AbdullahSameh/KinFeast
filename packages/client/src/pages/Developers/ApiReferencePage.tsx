import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import apiClient from "../../api/client";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import { docsChrome } from "./chrome";
import { CodeBlock, DataTable, DocPage, Mono, Note, Section } from "./ui";

interface SpecParameter {
  name: string;
  in: string;
  required?: boolean;
  description?: string;
  schema?: {
    type?: string;
    default?: unknown;
    minimum?: number;
    maximum?: number;
  };
}

interface SpecResponse {
  description?: string;
  content?: Record<string, { example?: unknown }>;
}

interface SpecOperation {
  tags?: string[];
  summary?: string;
  description?: string;
  parameters?: SpecParameter[];
  responses?: Record<string, SpecResponse>;
  security?: unknown[];
}

interface Spec {
  info?: { title?: string; version?: string; description?: string };
  servers?: { url: string }[];
  tags?: { name: string; description?: string }[];
  paths: Record<string, Record<string, SpecOperation>>;
}

const content = {
  en: {
    docTitle: "API reference | KinFeast Developers",
    eyebrow: "Reference",
    title: "API reference",
    intro:
      "Every endpoint the public API offers, with its parameters, its responses and a working example. This page is generated from the OpenAPI document the API publishes, so it cannot drift from what the server actually answers.",
    generatedFrom: "Generated from",
    requestExample: "Example request",
    optionalKey:
      "A key is optional here. Without one, the call is counted against your address.",
    tagIntro: {
      Recipes: "Published recipes, listed and fetched one by one.",
      Categories: "The categories recipes are filed under.",
      Chefs: "Public chef profiles and their recipes.",
    } as Record<string, string>,
    version: "Version",
  },
  ar: {
    docTitle: "مرجع الـ API | توثيق KinFeast",
    eyebrow: "المرجع",
    title: "مرجع الـ API",
    intro:
      "كل مسار تقدمه الواجهة العامة، مع معاملاته واستجاباته ومثال عملي. وهذه الصفحة مبنية من ملف OpenAPI الذي تنشره الواجهة، فلا تختلف عمّا يجيب به الخادم فعلًا.",
    generatedFrom: "مبني من",
    requestExample: "مثال للطلب",
    optionalKey: "المفتاح اختياري هنا. وبدونه يُحسب النداء على عنوانك.",
    tagIntro: {
      Recipes: "الوصفات المنشورة، تُسرد وتُقرأ واحدة واحدة.",
      Categories: "التصنيفات التي تُحفظ تحتها الوصفات.",
      Chefs: "ملفات الشيفات العامة ووصفاتهم.",
    } as Record<string, string>,
    version: "الإصدار",
  },
} as const;

const methodClass = (method: string): string => {
  switch (method.toUpperCase()) {
    case "GET":
      return "bg-emerald-700 text-white";
    default:
      return "bg-stone-700 text-white";
  }
};

const curlFor = (
  baseUrl: string,
  path: string,
  parameters: SpecParameter[],
): string => {
  const query = parameters
    .filter((parameter) => parameter.in === "query")
    .map(
      (parameter) =>
        `${parameter.name}=${parameter.schema?.default ?? parameter.name}`,
    );
  const filled = path.replace(/\{([^}]+)\}/g, (_match, name: string) => name);
  const url = `${baseUrl}${filled}${query.length ? `?${query.join("&")}` : ""}`;

  return `curl -H "Authorization: Bearer kf_live_YOUR_KEY" \\\n  "${url}"`;
};

function ApiReferencePage() {
  const { language } = useLanguage();
  const t = content[language];
  const chrome = docsChrome[language];

  useDocumentTitle(t.docTitle);

  const [spec, setSpec] = useState<Spec | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    apiClient
      .get<Spec>("/public/openapi.json")
      .then((response) => {
        if (active) setSpec(response.data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const baseUrl = spec?.servers?.[0]?.url ?? "";

  const groups = (() => {
    if (!spec) return [];

    const tagOrder = (spec.tags ?? []).map((tag) => tag.name);
    const byTag = new Map<
      string,
      { path: string; method: string; operation: SpecOperation }[]
    >();

    for (const [path, methods] of Object.entries(spec.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        const tag = operation.tags?.[0] ?? "Other";

        if (!byTag.has(tag)) byTag.set(tag, []);
        byTag.get(tag)!.push({ path, method, operation });
      }
    }

    return [...byTag.entries()].sort(
      (a, b) => tagOrder.indexOf(a[0]) - tagOrder.indexOf(b[0]),
    );
  })();

  return (
    <DocPage eyebrow={t.eyebrow} title={t.title} intro={t.intro}>
      {!spec && !failed && (
        <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
          <LoaderCircle size={16} className="animate-spin" />
          <span>{chrome.loading}</span>
        </div>
      )}

      {failed && (
        <Note tone="warn">
          {chrome.loadFailed}{" "}
          <a
            className="font-semibold underline"
            href={`${apiClient.defaults.baseURL}/public/openapi.json`}
            target="_blank"
            rel="noreferrer"
          >
            {chrome.specLink}
          </a>
        </Note>
      )}

      {spec && (
        <>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {t.generatedFrom} <Mono>{`${baseUrl}/openapi.json`}</Mono>
            {spec.info?.version ? ` · ${t.version} ${spec.info.version}` : ""}
          </p>

          {groups.map(([tag, operations]) => (
            <Section key={tag} title={tag}>
              {t.tagIntro[tag] && <p>{t.tagIntro[tag]}</p>}

              <div className="space-y-5">
                {operations.map(({ path, method, operation }) => {
                  const parameters = operation.parameters ?? [];
                  const responses = Object.entries(operation.responses ?? {});
                  const firstExample =
                    responses[0]?.[1]?.content?.["application/json"]?.example;

                  return (
                    <article
                      key={`${method}-${path}`}
                      id={`${method}-${path}`}
                      className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900"
                    >
                      <header className="flex flex-wrap items-center gap-3">
                        <span
                          className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${methodClass(method)}`}
                        >
                          {method.toUpperCase()}
                        </span>

                        <code
                          dir="ltr"
                          className="break-all font-mono text-sm font-semibold text-stone-900 dark:text-stone-100"
                        >
                          {path}
                        </code>
                      </header>

                      {operation.summary && (
                        <h3 className="mt-3 text-base font-bold text-stone-950 dark:text-white">
                          {operation.summary}
                        </h3>
                      )}

                      {operation.description && (
                        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                          {operation.description}
                        </p>
                      )}

                      <p className="mt-3 text-xs font-semibold text-stone-500 dark:text-stone-400">
                        {chrome.authRequired}: {chrome.authNote}
                      </p>

                      {parameters.length > 0 && (
                        <div className="mt-4">
                          <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-stone-300">
                            {chrome.parameters}
                          </h4>

                          <DataTable
                            head={[
                              chrome.name,
                              chrome.in,
                              chrome.type,
                              chrome.description,
                            ]}
                            rows={parameters.map((parameter) => [
                              <span key={`${parameter.name}-name`}>
                                <Mono>{parameter.name}</Mono>
                                {parameter.required ? ` · ${chrome.required}` : ""}
                              </span>,
                              parameter.in,
                              [
                                parameter.schema?.type ?? "string",
                                parameter.schema?.default !== undefined
                                  ? ` (${String(parameter.schema.default)})`
                                  : "",
                              ].join(""),
                              parameter.description ?? "",
                            ])}
                          />
                        </div>
                      )}

                      <div className="mt-4">
                        <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-stone-300">
                          {chrome.responses}
                        </h4>

                        <ul className="space-y-2">
                          {responses.map(([code, response]) => (
                            <li key={code} className="text-sm">
                              <span className="font-mono font-bold text-stone-900 dark:text-stone-100">
                                {code}
                              </span>
                              <span className="text-stone-600 dark:text-stone-300">
                                {" "}
                                · {response.description}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <CodeBlock
                        label={t.requestExample}
                        code={curlFor(baseUrl, path, parameters)}
                      />

                      {firstExample !== undefined && (
                        <CodeBlock
                          label={chrome.responseExample}
                          code={JSON.stringify(firstExample, null, 2)}
                        />
                      )}
                    </article>
                  );
                })}
              </div>
            </Section>
          ))}
        </>
      )}
    </DocPage>
  );
}

export default ApiReferencePage;
