export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:5000/api"
).replace(/\/+$/, "");

export const SPEC_URL = `${API_BASE_URL}/public/openapi.json`;

export const docsChrome = {
  en: {
    badge: "KinFeast for developers",
    title: "Developer documentation",
    subtitle:
      "Read-only access to published recipes, categories and public chef profiles.",
    downloadSpec: "Download OpenAPI specification",
    sidebarTitle: "Documentation",
    menuLabel: "Documentation menu",
    copy: "Copy",
    copied: "Copied",
    codeBlockLabel: "code example, scrollable",
    required: "required",
    parameters: "Parameters",
    name: "Name",
    in: "In",
    type: "Type",
    description: "Description",
    responses: "Responses",
    example: "Example request",
    responseExample: "Example response",
    authRequired: "API key optional",
    authNote:
      "Works without a key at the address limit. Add a key for the higher key limit.",
    loading: "Loading the specification...",
    loadFailed:
      "The specification could not be loaded right now. You can still download it directly.",
    retry: "Try again",
    groups: {
      start: "Getting started",
      api: "API",
      guides: "Guides",
    },
    links: {
      introduction: "Introduction",
      authentication: "Authentication",
      reference: "API reference",
      rateLimits: "Rate limits",
      errors: "Errors",
      pagination: "Pagination",
      changelog: "Changelog",
    },
    keysLink: "Create an API key",
    specLink: "Open the raw specification",
  },
  ar: {
    badge: "KinFeast للمطوّرين",
    title: "توثيق المطوّرين",
    subtitle:
      "وصول للقراءة فقط إلى الوصفات المنشورة والتصنيفات وملفات الشيفات العامة.",
    downloadSpec: "تنزيل مواصفات OpenAPI",
    sidebarTitle: "التوثيق",
    menuLabel: "قائمة التوثيق",
    copy: "نسخ",
    copied: "تم النسخ",
    codeBlockLabel: "مثال برمجي قابل للتمرير",
    required: "مطلوب",
    parameters: "المعاملات",
    name: "الاسم",
    in: "الموضع",
    type: "النوع",
    description: "الوصف",
    responses: "الاستجابات",
    example: "مثال للطلب",
    responseExample: "مثال للاستجابة",
    authRequired: "مفتاح الـ API اختياري",
    authNote:
      "تعمل بلا مفتاح ضمن حد العنوان، وأضف مفتاحًا لحد المفتاح الأعلى.",
    loading: "جارٍ تحميل المواصفات...",
    loadFailed:
      "تعذّر تحميل المواصفات الآن. ويمكنك تنزيلها مباشرة من الرابط.",
    retry: "إعادة المحاولة",
    groups: {
      start: "البداية",
      api: "الـ API",
      guides: "الأدلة",
    },
    links: {
      introduction: "المقدمة",
      authentication: "المصادقة",
      reference: "مرجع الـ API",
      rateLimits: "حدود الاستخدام",
      errors: "الأخطاء",
      pagination: "تقسيم الصفحات",
      changelog: "سجل التغييرات",
    },
    keysLink: "أنشئ مفتاح API",
    specLink: "افتح المواصفات الخام",
  },
} as const;
