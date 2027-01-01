/**
 * One meta description per page, in both site languages.
 *
 * The document head ships with a single description in index.html, so every
 * route used to advertise the same sentence. This map gives each page its own
 * text; pages whose content comes from the database (a recipe, a chef, a
 * collection, a job) set their own through useMetaDescription.
 */
export type PageLanguage = "en" | "ar";

interface PageDescription {
  en: string;
  ar: string;
}

const descriptions: Record<string, PageDescription> = {
  "/": {
    en: "KinFeast is a recipe platform where home cooks and chefs share recipes, discover new dishes and find the chefs behind the food.",
    ar: "كينفيست منصة وصفات يشارك فيها الطهاة والطُهاة المنزليون وصفاتهم، وتكتشف فيها أطباقًا جديدة والطهاة الذين يقفون خلفها.",
  },
  "/recipes": {
    en: "Browse every published recipe on KinFeast by category, cuisine, cooking time and difficulty, then open the full recipe with ingredients and steps.",
    ar: "تصفَّح كل وصفة منشورة على كينفيست حسب التصنيف والمطبخ ووقت الطهي ودرجة الصعوبة، ثم افتح الوصفة كاملة بمكوّناتها وخطواتها.",
  },
  "/trending": {
    en: "The recipes getting the most likes and views on KinFeast right now, ranked so you can see what the community is cooking.",
    ar: "الوصفات الأكثر إعجابًا ومشاهدةً على كينفيست الآن، مرتَّبة لترى ما يطبخه المجتمع حاليًا.",
  },
  "/categories": {
    en: "Every KinFeast recipe category, from main dishes and desserts to drinks, each linking to the recipes published in it.",
    ar: "كل تصنيفات وصفات كينفيست، من الأطباق الرئيسية والحلويات إلى المشروبات، وكل تصنيف يقودك إلى وصفاته المنشورة.",
  },
  "/cook-with-what-you-have": {
    en: "Tell KinFeast what is in your kitchen and it finds recipes you can cook now, showing what you already have and what is still missing.",
    ar: "أخبر كينفيست بما في مطبخك فيجد لك وصفات يمكنك طهيها الآن، ويبيّن ما لديك وما ينقصك.",
  },
  "/chefs": {
    en: "Browse the chefs publishing on KinFeast, see their recipes, followers and cuisines, and follow the ones you want to cook with.",
    ar: "تصفَّح الطهاة المنشورين على كينفيست، واطّلع على وصفاتهم ومتابعيهم ومطابخهم، وتابِع من تريد الطهي معه.",
  },
  "/about": {
    en: "What KinFeast is, why it exists and how it works: a recipe and chef platform built around the people who cook.",
    ar: "ما كينفيست، ولماذا وُجدت، وكيف تعمل: منصة وصفات وطهاة مبنية حول من يطبخون.",
  },
  "/contact": {
    en: "Contact the KinFeast team about the site, your account, a recipe, or working with us. We reply to every message.",
    ar: "تواصل مع فريق كينفيست بخصوص الموقع أو حسابك أو وصفة أو التعاون معنا. نرد على كل رسالة.",
  },
  "/how-it-works": {
    en: "How KinFeast works for cooks and chefs: finding recipes, saving favourites, following chefs and publishing your own recipes.",
    ar: "كيف تعمل كينفيست للطُهاة والطهاة: إيجاد الوصفات، وحفظ المفضلة، ومتابعة الطهاة، ونشر وصفاتك.",
  },
  "/help": {
    en: "KinFeast Help Center: answers about accounts, recipes, reviews, notifications and the API, organised by topic.",
    ar: "مركز مساعدة كينفيست: إجابات عن الحساب والوصفات والتقييمات والإشعارات وواجهة البرمجة، مرتَّبة بحسب الموضوع.",
  },
  "/press": {
    en: "The KinFeast press room: the story behind the platform, media resources, and how journalists and creators can reach us.",
    ar: "غرفة أخبار كينفيست: قصة المنصة، ومواد إعلامية، وكيف يصل الصحفيون وصنّاع المحتوى إلينا.",
  },
  "/careers": {
    en: "Food jobs posted by restaurants, cooking channels and brands on KinFeast. Chefs apply with their KinFeast profile.",
    ar: "وظائف في مجال الطعام تنشرها المطاعم وقنوات الطهي والعلامات التجارية على كينفيست، ويتقدّم الطهاة بملفهم على كينفيست.",
  },
  "/featured-chefs": {
    en: "The KinFeast chefs the community loves most, ranked by the total likes on their published recipes.",
    ar: "أكثر طهاة كينفيست محبةً لدى المجتمع، مرتَّبون بحسب مجموع الإعجابات على وصفاتهم المنشورة.",
  },
  "/become-a-chef": {
    en: "Open a free chef account on KinFeast, publish recipes with photos and steps, and build a following.",
    ar: "افتح حساب طاهٍ مجانيًا على كينفيست، وانشر وصفات بالصور والخطوات، وابنِ جمهورك.",
  },
  "/creator-program": {
    en: "The KinFeast Creator Program for food creators with an audience: publish recipes, collaborate with the platform and reach its community.",
    ar: "برنامج صنّاع المحتوى في كينفيست لصنّاع الطعام ذوي الجمهور: انشر وصفات وتعاون مع المنصة ووصل إلى مجتمعها.",
  },
  "/partner-with-us": {
    en: "The ways restaurants, brands, creators and advertisers work with KinFeast, with the route that fits each one.",
    ar: "طرق تعاون المطاعم والعلامات التجارية وصنّاع المحتوى والمعلنين مع كينفيست، ولكلٍّ منها مساره.",
  },
  "/business": {
    en: "KinFeast Business: restaurant promotion, brand collaborations and advertising for the businesses behind the food.",
    ar: "كينفيست للأعمال: ترويج المطاعم وتعاون العلامات التجارية والإعلان للشركات التي تقف خلف الطعام.",
  },
  "/business/restaurants": {
    en: "Put your restaurant in front of people choosing where to eat on KinFeast, and post kitchen jobs chefs apply to with their cooking.",
    ar: "ضع مطعمك أمام من يختارون أين يأكلون على كينفيست، وانشر وظائف المطبخ يتقدّم إليها الطهاة بطبخهم.",
  },
  "/business/brands": {
    en: "Brand collaborations on KinFeast: recipes cooked by KinFeast chefs with your product, creator content, or both.",
    ar: "تعاون العلامات التجارية على كينفيست: وصفات يطبخها طهاة كينفيست بمنتجك، أو محتوى من صنّاع المحتوى، أو كليهما.",
  },
  "/business/advertising": {
    en: "Advertising on KinFeast: a format agreed for the platform, with what you get written down before you pay.",
    ar: "الإعلان على كينفيست: صيغة متَّفق عليها للمنصة، وما تحصل عليه مكتوب قبل الدفع.",
  },
  "/business/terms": {
    en: "KinFeast business terms and policies for restaurant promotion, brand collaborations and advertising.",
    ar: "شروط وسياسات الأعمال في كينفيست لترويج المطاعم وتعاون العلامات التجارية والإعلان.",
  },
  "/business/api": {
    en: "KinFeast API licensing for businesses that want recipe and chef data: what the licence covers and how to apply.",
    ar: "ترخيص واجهة كينفيست البرمجية للشركات التي تريد بيانات الوصفات والطهاة: ما يشمله الترخيص وكيف تتقدّم.",
  },
  "/developers": {
    en: "KinFeast public API documentation: authentication, endpoints, rate limits, errors and pagination for developers building on the platform.",
    ar: "توثيق واجهة كينفيست البرمجية العامة: المصادقة ونقاط الوصول والحدود والأخطاء وترقيم الصفحات للمطوّرين.",
  },
  "/developers/authentication": {
    en: "How to authenticate against the KinFeast API: create a key in your settings and send it with every request.",
    ar: "كيف تصادق على واجهة كينفيست البرمجية: أنشئ مفتاحًا من إعداداتك وأرسله مع كل طلب.",
  },
  "/developers/api-reference": {
    en: "Every KinFeast API endpoint with its parameters and response shape: recipes, categories and chefs.",
    ar: "كل نقاط وصول واجهة كينفيست البرمجية بمعاملاتها وشكل استجابتها: الوصفات والتصنيفات والطهاة.",
  },
  "/developers/guides/rate-limits": {
    en: "The KinFeast API rate limits, what each limit allows per key, and what a 429 response returns.",
    ar: "حدود معدل استخدام واجهة كينفيست البرمجية، وما يسمح به كل حد لكل مفتاح، وما تعيده استجابة 429.",
  },
  "/developers/guides/errors": {
    en: "The error codes the KinFeast API returns, what each one means and how to handle it.",
    ar: "رموز الأخطاء التي تعيدها واجهة كينفيست البرمجية، ومعنى كل رمز وكيفية التعامل معه.",
  },
  "/developers/guides/pagination": {
    en: "How pagination works on the KinFeast API: page and limit parameters and the pagination block in every list response.",
    ar: "كيف يعمل ترقيم الصفحات في واجهة كينفيست البرمجية: معاملا page و limit وكتلة الترقيم في كل استجابة قائمة.",
  },
  "/developers/changelog": {
    en: "Changes to the KinFeast public API, newest first.",
    ar: "التغييرات في واجهة كينفيست البرمجية العامة، الأحدث أولًا.",
  },
  "/privacy": {
    en: "How KinFeast collects, uses and protects your data, what you control, and how to export or delete your account.",
    ar: "كيف تجمع كينفيست بياناتك وتستخدمها وتحميها، وما تتحكم فيه، وكيف تصدّر حسابك أو تحذفه.",
  },
  "/terms": {
    en: "The terms you agree to when you use KinFeast: your account, the recipes you publish and how the platform is run.",
    ar: "الشروط التي توافق عليها عند استخدام كينفيست: حسابك، والوصفات التي تنشرها، وكيف تُدار المنصة.",
  },
  "/cookies": {
    en: "Which cookies KinFeast sets, what each one is for, and how to control them in your browser.",
    ar: "ملفات تعريف الارتباط التي تستخدمها كينفيست، ووظيفة كل منها، وكيف تتحكم فيها من متصفحك.",
  },
  "/accessibility": {
    en: "KinFeast's accessibility commitment, the standards the site is built to, and how to report a barrier.",
    ar: "التزام كينفيست بإتاحة الموقع، والمعايير التي بُني عليها، وكيف تبلّغ عن أي عائق.",
  },
  "/community-guidelines": {
    en: "The rules for publishing recipes, reviews and profiles on KinFeast, and what happens when they are broken.",
    ar: "قواعد نشر الوصفات والتقييمات والملفات على كينفيست، وما يحدث عند مخالفتها.",
  },
  "/under-development": {
    en: "A KinFeast section that is still being built.",
    ar: "قسم من كينفيست ما زال قيد الإنشاء.",
  },
  "/login": {
    en: "Sign in to your KinFeast account to save recipes, follow chefs and manage your profile.",
    ar: "سجّل الدخول إلى حسابك على كينفيست لحفظ الوصفات ومتابعة الطهاة وإدارة ملفك.",
  },
  "/register": {
    en: "Create a free KinFeast account as a cook, chef or employer, and start saving recipes or publishing your own.",
    ar: "أنشئ حسابًا مجانيًا على كينفيست كطاهٍ منزلي أو طاهٍ محترف أو صاحب عمل، وابدأ بحفظ الوصفات أو نشر وصفاتك.",
  },
  "/forgot-password": {
    en: "Reset your KinFeast password: enter your email and we send you a link to set a new one.",
    ar: "استعد كلمة مرور حسابك على كينفيست: أدخل بريدك ونرسل لك رابطًا لتعيين كلمة مرور جديدة.",
  },
  "/reset-password": {
    en: "Set a new password for your KinFeast account.",
    ar: "عيّن كلمة مرور جديدة لحسابك على كينفيست.",
  },
  "/verify-email": {
    en: "Verify the email address on your KinFeast account.",
    ar: "أكّد عنوان بريدك الإلكتروني في حسابك على كينفيست.",
  },
};

export function getPageDescription(
  pathname: string,
  language: PageLanguage,
): string | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  const entry = descriptions[path];

  return entry ? entry[language] : null;
}
