import {
  ArrowLeft,
  ImagePlus,
  Link as LinkIcon,
  LoaderCircle,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  addRecipeIngredient,
  addRecipeMedia,
  createRecipe,
  deleteRecipeIngredient,
  deleteRecipeMedia,
  getMyRecipe,
  updateRecipe,
  updateRecipeIngredient,
  type RecipeDifficulty,
} from "../../api/chef-recipes.api";
import { getCuisines, getRecipeCategories } from "../../api/recipes.api";
import {
  createVideoUploadSession,
  importRecipeFromLink,
  importRecipeFromAudioChunk,
  importRecipeFromText,
  importRecipeFromYoutube,
  RecipeImportError,
  runVideoImportStep,
  uploadVideoToGemini,
  type ImportedRecipe,
} from "../../api/recipe-import.api";
import { uploadRecipeImage } from "../../api/uploads.api";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useLanguage } from "../../hooks/useLanguage";
import {
  AudioExtractionError,
  extractSpeechAudio,
  SPEECH_MIME,
} from "../../features/recipe-import/extractAudio";
import { mergeChunkRecipes } from "../../features/recipe-import/mergeChunks";
import { translations } from "../../i18n";
import { getRecipeCategoryName } from "../../utils/recipeCategoryTranslations";

interface IngredientRow {
  key: string;
  name: string;
  quantity: string;
  initialId?: string;
  initialName?: string;
  initialQuantity?: string;
}

interface MediaRow {
  key: string;
  url: string;
  initialId?: string;
}

interface Option {
  id: number | string;
  name: string;
}

/** The import limits shown to the chef, and the ones the upload enforces. */
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 60 * 60;
const VIDEO_POLL_INTERVAL_MS = 2000;

/** One uploaded video being read: the file on Google, and when the upload started. */
interface VideoJob {
  fileName: string;
  displayName: string;
  startedAt: number;
}
const VIDEO_POLL_LIMIT = 180;

let rowCounter = 0;

const nextKey = () => {
  rowCounter += 1;

  return `row-${rowCounter}`;
};

const emptyIngredient = (): IngredientRow => ({
  key: nextKey(),
  name: "",
  quantity: "",
});

function RecipeFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const { language } = useLanguage();
  const t = translations[language].recipeForm;

  useDocumentTitle(isEdit ? t.editDocTitle : t.newDocTitle);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Option[]>([]);
  const [cuisines, setCuisines] = useState<Option[]>([]);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [cuisineId, setCuisineId] = useState("");
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>("Easy");
  const [cookingTime, setCookingTime] = useState("");
  const [servings, setServings] = useState("");
  const [instructions, setInstructions] = useState("");
  const [coverImage, setCoverImage] = useState("");

  const [ingredients, setIngredients] = useState<IngredientRow[]>([
    emptyIngredient(),
  ]);
  const [initialIngredients, setInitialIngredients] = useState<
    IngredientRow[]
  >([]);

  const [media, setMedia] = useState<MediaRow[]>([]);
  const [initialMedia, setInitialMedia] = useState<MediaRow[]>([]);
  const [mediaUrl, setMediaUrl] = useState("");

  const [isLoading, setIsLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [error, setError] = useState("");

  const [importLink, setImportLink] = useState("");
  const [importText, setImportText] = useState("");
  const [importingKind, setImportingKind] = useState<
    "link" | "text" | "youtube" | "video" | null
  >(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [preparingAudio, setPreparingAudio] = useState(false);
  /** Which piece of a long recording is being read, once it is split. */
  const [chunkProgress, setChunkProgress] = useState<{
    index: number;
    total: number;
  } | null>(null);
  const [mergingParts, setMergingParts] = useState(false);
  const [importError, setImportError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const retryImportRef = useRef<(() => void) | null>(null);
  const [importServings, setImportServings] = useState<number | null>(null);
  const [importedSource, setImportedSource] = useState<
    "page" | "text" | "video" | null
  >(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [categoryList, cuisineList] = await Promise.all([
          getRecipeCategories(),
          getCuisines(),
        ]);

        setCategories(
          categoryList.map((category) => ({
            id: category.id,
            name: getRecipeCategoryName(
              { name: category.name, slug: category.slug },
              language,
            ),
          })),
        );
        setCuisines(
          cuisineList.map((cuisine) => ({
            id: cuisine.id,
            name: cuisine.name,
          })),
        );
      } catch {
        // Options failing is not fatal: the select stays empty and submit
        // reports the missing category.
      }
    };

    void loadOptions();
  }, [language]);

  const loadRecipe = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    setLoadError("");

    try {
      const recipe = await getMyRecipe(id);

      setTitle(recipe.title);
      setDescription(recipe.description ?? "");
      setCategoryId(String(recipe.category_id));
      setCuisineId(recipe.cuisine_id ? String(recipe.cuisine_id) : "");
      setDifficulty(recipe.difficulty);
      setCookingTime(recipe.cooking_time ? String(recipe.cooking_time) : "");
      setServings(recipe.servings ? String(recipe.servings) : "");
      setInstructions(recipe.instructions);
      setCoverImage(recipe.recipe_image ?? "");

      const ingredientRows = recipe.ingredients.map((ingredient) => ({
        key: nextKey(),
        name: ingredient.name,
        quantity: ingredient.quantity ?? "",
        initialId: ingredient.ingredient_id,
        initialName: ingredient.name,
        initialQuantity: ingredient.quantity ?? "",
      }));

      setIngredients(
        ingredientRows.length > 0 ? ingredientRows : [emptyIngredient()],
      );
      setInitialIngredients(ingredientRows);

      const mediaRows = recipe.media.map((item) => ({
        key: nextKey(),
        url: item.media_url,
        initialId: item.id,
      }));

      setMedia(mediaRows);
      setInitialMedia(mediaRows);
    } catch {
      setLoadError(t.loadError);
    } finally {
      setIsLoading(false);
    }
  }, [id, t.loadError]);

  useEffect(() => {
    void loadRecipe();
  }, [loadRecipe]);

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;

    setIsUploadingCover(true);
    setError("");

    try {
      setCoverImage(await uploadRecipeImage(file));
    } catch {
      setError(t.errorUpload);
    } finally {
      setIsUploadingCover(false);

      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  const handleGalleryUpload = async (file: File | undefined) => {
    if (!file) return;

    setIsUploadingGallery(true);
    setError("");

    try {
      const url = await uploadRecipeImage(file);
      setMedia((current) => [...current, { key: nextKey(), url }]);
    } catch {
      setError(t.errorUpload);
    } finally {
      setIsUploadingGallery(false);

      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  const addMediaUrl = () => {
    const url = mediaUrl.trim();

    if (!url) return;

    setMedia((current) => [...current, { key: nextKey(), url }]);
    setMediaUrl("");
  };

  const updateIngredient = (
    key: string,
    field: "name" | "quantity",
    value: string,
  ) => {
    setIngredients((current) =>
      current.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  };

  const applyImportedRecipe = (
    recipe: ImportedRecipe,
    source: "page" | "text" | "video",
  ) => {
    setTitle(recipe.title);
    setDescription(recipe.description ?? "");

    if (recipe.categoryId) setCategoryId(String(recipe.categoryId));
    if (recipe.cookingTimeMinutes) {
      setCookingTime(String(recipe.cookingTimeMinutes));
    }

    setInstructions(recipe.steps.join("\n"));
    setIngredients(
      recipe.ingredients.length > 0
        ? recipe.ingredients.map((ingredient) => ({
            key: nextKey(),
            name: ingredient.name,
            quantity: ingredient.quantity ?? "",
          }))
        : [emptyIngredient()],
    );

    if (recipe.servings) setServings(String(recipe.servings));

    setImportServings(recipe.servings);
    setImportedSource(source);
  };

  const handleImport = async (kind: "link" | "text" | "youtube") => {
    const value = (kind === "text" ? importText : importLink).trim();

    if (!value) {
      setImportError(kind === "link" ? t.importInvalidUrl : t.importTextTooShort);

      return;
    }

    setImportingKind(kind);
    setImportError("");
    setImportBusy(false);
    retryImportRef.current = null;
    setImportedSource(null);
    setImportServings(null);

    try {
      const result =
        kind === "youtube"
          ? await importRecipeFromYoutube(value, language)
          : kind === "link"
            ? await importRecipeFromLink(value, language)
            : await importRecipeFromText(value, language);

      applyImportedRecipe(
        result.recipe,
        kind === "text" ? "text" : "page",
      );
    } catch (importFailure) {
      const code =
        importFailure instanceof RecipeImportError
          ? importFailure.code
          : "IMPORT_FAILED";

      const overloaded = code === "GEMINI_BUSY";

      setImportBusy(overloaded);
      retryImportRef.current = overloaded
        ? () => void handleImport(kind)
        : null;

      setImportError(
        overloaded
          ? t.importBusy
          : code === "INVALID_URL"
            ? t.importInvalidUrl
            : code === "PAGE_UNREADABLE"
              ? t.importLinkFailed
              : code === "TEXT_TOO_SHORT"
                ? t.importTextTooShort
                : code === "RATE_LIMITED"
                  ? t.importRateLimited
                  : code === "NO_CAPTIONS"
                    ? t.importNoCaptions
                    : t.importError,
      );
    } finally {
      setImportingKind(null);
    }
  };

  const readVideoSeconds = (file: File): Promise<number | null> =>
    new Promise((resolve) => {
      const element = document.createElement("video");
      const url = URL.createObjectURL(file);

      const finish = (seconds: number | null) => {
        URL.revokeObjectURL(url);
        resolve(seconds);
      };

      element.preload = "metadata";
      element.onloadedmetadata = () =>
        finish(Number.isFinite(element.duration) ? element.duration : null);
      element.onerror = () => finish(null);
      element.src = url;
    });

  /** The last upload, so a retry runs on the same Google file. */
  const videoJobRef = useRef<VideoJob | null>(null);

  /**
   * A long recording is read piece by piece. The pieces stay in the page, and
   * so do the answers already read, so a retry picks up where it stopped
   * instead of starting the recording again.
   */
  const chunkJobRef = useRef<{
    pieces: Blob[];
    recipes: ImportedRecipe[];
    nextIndex: number;
  } | null>(null);

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        const comma = result.indexOf(",");

        resolve(comma >= 0 ? result.slice(comma + 1) : "");
      };

      reader.onerror = () => reject(new AudioExtractionError("failed"));
      reader.readAsDataURL(blob);
    });

  /** Reads every piece of a long recording, then joins the answers into one recipe. */
  const runChunkedImport = async () => {
    const job = chunkJobRef.current;

    if (!job) return;

    setChunkProgress({ index: job.nextIndex, total: job.pieces.length });

    while (job.nextIndex < job.pieces.length) {
      const index = job.nextIndex;
      const audio = await blobToBase64(job.pieces[index]);
      const recipe = await importRecipeFromAudioChunk(
        audio,
        SPEECH_MIME,
        language,
        index,
        job.pieces.length,
      );

      job.recipes.push(recipe);
      job.nextIndex = index + 1;
      setChunkProgress({ index: job.nextIndex, total: job.pieces.length });
    }

    setMergingParts(true);
    applyImportedRecipe(mergeChunkRecipes(job.recipes), "video");
  };

  const pollVideoJob = async (job: VideoJob) => {
    let attempt = 0;

    for (let poll = 0; poll < VIDEO_POLL_LIMIT; poll += 1) {
      const step = await runVideoImportStep(
        job.fileName,
        language,
        attempt,
        job.displayName,
        job.startedAt,
      );

      if (step.status === "done" && step.recipe) {
        applyImportedRecipe(step.recipe, "video");

        return;
      }

      if (step.status === "failed") {
        throw new RecipeImportError(step.code ?? "IMPORT_FAILED", "failed");
      }

      if (step.status === "retry") {
        attempt = step.nextAttempt ?? attempt + 1;

        continue;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, VIDEO_POLL_INTERVAL_MS),
      );
    }

    throw new RecipeImportError("GEMINI_BUSY", "still working");
  };

  /**
   * A busy or failed model is the server's problem, not the chef's: the upload
   * stays on Google for ten minutes, so the retry button runs on the same file
   * instead of asking for it again.
   */
  const reportVideoFailure = (importFailure: unknown) => {
    const code =
      importFailure instanceof RecipeImportError
        ? importFailure.code
        : "IMPORT_FAILED";
    const retryable =
      code === "GEMINI_BUSY" || code === "GEMINI_TIMEOUT" || code === "GEMINI_FAILED";

    setImportBusy(retryable);
    retryImportRef.current = retryable
      ? () => {
          setImportError("");
          setImportBusy(false);
          setImportingKind("video");

          // A split recording resumes at the piece that failed; a single file
          // reuses the Google file it already uploaded.
          if (chunkJobRef.current) {
            void runChunkedImport()
              .catch(reportVideoFailure)
              .finally(() => {
                setImportingKind(null);
                setChunkProgress(null);
                setMergingParts(false);
              });

            return;
          }

          const job = videoJobRef.current;

          if (!job) return;

          void pollVideoJob(job)
            .catch(reportVideoFailure)
            .finally(() => setImportingKind(null));
        }
      : null;

    setImportError(
      code === "GEMINI_UNAVAILABLE"
        ? t.importUnavailable
        : code === "GEMINI_QUOTA"
        ? t.importQuota
        : code === "GEMINI_BUSY"
          ? t.importBusy
          : code === "GEMINI_TIMEOUT"
            ? t.importTimeout
            : code === "GEMINI_FAILED"
          ? t.importFailedKeep
          : code === "VIDEO_TOO_LARGE"
            ? t.importVideoTooLarge
            : code === "UPLOAD_FAILED" || code === "INVALID_UPLOAD"
              ? t.importVideoFailed
              : code === "RATE_LIMITED"
                ? t.importRateLimited
                : t.importError,
    );
  };

  const handleVideoFile = async (file: File | undefined) => {
    if (!file) return;

    if (file.size > MAX_VIDEO_BYTES) {
      setImportError(t.importVideoTooLarge);

      return;
    }

    const seconds = await readVideoSeconds(file);

    if (seconds !== null && seconds > MAX_VIDEO_SECONDS) {
      setImportError(t.importVideoTooLong);

      return;
    }

    setImportingKind("video");
    setUploadProgress(null);
    setPreparingAudio(true);
    setImportError("");
    setImportBusy(false);
    retryImportRef.current = null;
    setImportedSource(null);
    setImportServings(null);
    setChunkProgress(null);
    setMergingParts(false);
    chunkJobRef.current = null;
    videoJobRef.current = null;

    try {
      // The video itself never leaves the device: only its audio leaves it.
      const pieces = await extractSpeechAudio(file, seconds);

      setPreparingAudio(false);

      // A long recording is read as a few pieces, each one inside its own
      // request. A short one keeps the single-file path it has always had.
      if (pieces.length > 1) {
        chunkJobRef.current = { pieces, recipes: [], nextIndex: 0 };

        await runChunkedImport();

        return;
      }

      const audio = pieces[0];

      setUploadProgress(0);

      const session = await createVideoUploadSession(audio.size, SPEECH_MIME);
      const startedAt = Date.now();
      const uploaded = await uploadVideoToGemini(
        session.uploadUrl,
        audio,
        setUploadProgress,
      );

      setUploadProgress(null);

      const job: VideoJob = {
        fileName: uploaded?.name ?? "",
        displayName: session.displayName,
        startedAt,
      };

      videoJobRef.current = job;

      await pollVideoJob(job);
    } catch (importFailure) {
      if (importFailure instanceof AudioExtractionError) {
        // The device could not read the file: say so and point at the text
        // import, rather than leaving the chef with nothing.
        setImportError(t.importAudioFailed);
      } else {
        reportVideoFailure(importFailure);
      }
    } finally {
      setImportingKind(null);
      setUploadProgress(null);
      setPreparingAudio(false);
      setChunkProgress(null);
      setMergingParts(false);
    }
  };

  const syncIngredients = async (recipeId: string) => {
    const wanted = new Map<string, IngredientRow>();

    for (const row of ingredients) {
      const name = row.name.trim();

      if (!name) continue;

      wanted.set(name.toLowerCase(), row);
    }

    for (const initial of initialIngredients) {
      const name = (initial.initialName ?? "").toLowerCase();

      if (!wanted.has(name) && initial.initialId) {
        await deleteRecipeIngredient(recipeId, initial.initialId);
      }
    }

    for (const row of wanted.values()) {
      const name = row.name.trim();
      const quantity = row.quantity.trim();

      const initial = initialIngredients.find(
        (item) => (item.initialName ?? "").toLowerCase() === name.toLowerCase(),
      );

      if (!initial) {
        await addRecipeIngredient(recipeId, { name, quantity });

        continue;
      }

      if (quantity !== (initial.initialQuantity ?? "") && initial.initialId) {
        await updateRecipeIngredient(
          recipeId,
          initial.initialId,
          quantity || null,
        );
      }
    }
  };

  const syncMedia = async (recipeId: string) => {
    const wantedUrls = new Set(media.map((row) => row.url));

    for (const initial of initialMedia) {
      if (!wantedUrls.has(initial.url) && initial.initialId) {
        await deleteRecipeMedia(recipeId, initial.initialId);
      }
    }

    for (const row of media) {
      if (row.initialId) continue;

      await addRecipeMedia(recipeId, {
        media_type: "image",
        media_url: row.url,
      });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const minutes = Number(cookingTime);
    const servingsNumber = servings.trim() === "" ? null : Number(servings);

    if (
      !title.trim() ||
      !categoryId ||
      !instructions.trim() ||
      !Number.isInteger(minutes) ||
      minutes <= 0
    ) {
      setError(t.errorRequired);

      return;
    }

    if (
      servingsNumber !== null &&
      (!Number.isInteger(servingsNumber) ||
        servingsNumber <= 0 ||
        servingsNumber > 100)
    ) {
      setError(t.errorServings);

      return;
    }

    if (ingredients.filter((row) => row.name.trim()).length === 0) {
      setError(t.errorIngredients);

      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        category_id: Number(categoryId),
        cuisine_id: cuisineId ? Number(cuisineId) : null,
        cooking_time: minutes,
        servings: servingsNumber,
        difficulty,
        instructions: instructions.trim(),
        recipe_image: coverImage.trim() || null,
      };

      let recipeId = id;

      if (isEdit && id) {
        await updateRecipe(id, payload);
      } else {
        const created = await createRecipe(payload);
        recipeId = created.id;
      }

      if (!recipeId) {
        throw new Error(t.errorGeneric);
      }

      await syncIngredients(recipeId);
      await syncMedia(recipeId);

      navigate("/chef/recipes");
    } catch (submitError) {
      setError(
        submitError instanceof Error && submitError.message
          ? submitError.message
          : t.errorGeneric,
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <main className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
        <div className="page-container flex items-center gap-3 py-16 text-sm text-stone-500 dark:text-stone-400">
          <LoaderCircle size={18} className="animate-spin" />
          {t.loading}
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
        <div className="page-container py-16">
          <p className="text-sm text-stone-600 dark:text-stone-300">
            {loadError}
          </p>

          <Link
            to="/chef/recipes"
            className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-700 transition hover:border-orange-400 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200"
          >
            <ArrowLeft size={16} className="rtl:rotate-180" />
            {t.cancel}
          </Link>
        </div>
      </main>
    );
  }

  const inputClass =
    "w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-500/10 dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:focus:border-orange-500";
  const labelClass =
    "mb-2.5 block text-sm font-semibold text-stone-800 dark:text-stone-200";
  const sectionClass =
    "rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-stone-900 sm:p-8";

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-stone-50 dark:bg-stone-950">
      <div className="page-container py-10 sm:py-14">
        <Link
          to="/chef/recipes"
          className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 transition hover:text-orange-700 dark:text-stone-400 dark:hover:text-orange-400"
        >
          <ArrowLeft size={16} className="rtl:rotate-180" />
          {t.cancel}
        </Link>

        <div className="mt-6 mb-10">
          <span className="inline-flex rounded-full bg-orange-500/10 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400">
            {isEdit ? t.editBadge : t.newBadge}
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-950 dark:text-white sm:text-4xl">
            {isEdit ? t.editTitle : t.newTitle}
          </h1>

          <p className="mt-3 max-w-2xl text-stone-600 dark:text-stone-400">
            {isEdit ? t.editSubtitle : t.newSubtitle}
          </p>
        </div>

        {!isEdit && (
          <section className={`${sectionClass} mb-6`}>
            <h2 className="text-lg font-bold text-stone-950 dark:text-white">
              {t.importTitle}
            </h2>

            <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
              {t.importHint}
            </p>

            {/*
              The YouTube link input is deliberately not rendered. YouTube now
              refuses to hand captions to datacenter addresses ("Sign in to
              confirm you're not a bot"), so every ordinary video failed and the
              chef only ever saw an error. The endpoint, the caption reader and
              the request code are all still here: putting this input back is the
              only change needed. It would work again with a paid caption service
              or a residential proxy, and without one of those it stays off.

              <div className="mt-5">
                <label htmlFor="recipe-import-url" className={labelClass}>
                  {t.importUrlLabel}
                </label>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <input
                    id="recipe-import-url"
                    type="url"
                    value={importLink}
                    onChange={(event) => setImportLink(event.target.value)}
                    placeholder={t.importUrlPlaceholder}
                    className={`${inputClass} sm:flex-1`}
                  />
                  <button type="button" onClick={() => void handleImport("youtube")}>
                    {t.importButton}
                  </button>
                </div>
              </div>
            */}

            <div className="mt-5 space-y-5">
              <div>
                <label htmlFor="recipe-import-link" className={labelClass}>
                  {t.importLinkLabel}
                </label>

                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <input
                    id="recipe-import-link"
                    type="url"
                    value={importLink}
                    onChange={(event) => setImportLink(event.target.value)}
                    placeholder={t.importLinkPlaceholder}
                    disabled={importingKind !== null}
                    className={`${inputClass} sm:flex-1`}
                  />

                  <button
                    type="button"
                    onClick={() => void handleImport("link")}
                    disabled={importingKind !== null}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-900 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-stone-800 disabled:opacity-70 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-200"
                  >
                    {importingKind === "link" ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <LinkIcon size={16} />
                    )}
                    {importingKind === "link"
                      ? t.importing
                      : t.importLinkButton}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="recipe-import-video" className={labelClass}>
                  {t.importVideoLabel}
                </label>

                <input
                  ref={videoInputRef}
                  id="recipe-import-video"
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  aria-describedby="recipe-import-video-note"
                  className="sr-only"
                  onChange={(event) =>
                    void handleVideoFile(event.target.files?.[0])
                  }
                />

                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    disabled={importingKind !== null}
                    className="inline-flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
                  >
                    {importingKind === "video" ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <Upload size={16} />
                    )}
                    {importingKind === "video"
                      ? preparingAudio
                        ? t.importPreparingAudio
                        : mergingParts
                          ? t.importMergingParts
                          : chunkProgress
                            ? `${t.importReadingPart} ${Math.min(chunkProgress.index + 1, chunkProgress.total)}/${chunkProgress.total}`
                            : uploadProgress === null
                              ? t.importReading
                              : `${t.importUploading} ${uploadProgress}%`
                      : t.importVideoButton}
                  </button>
                </div>

                <p
                  id="recipe-import-video-note"
                  className="mt-2 text-xs text-stone-500 dark:text-stone-400"
                >
                  {t.importVideoLimits}
                </p>
              </div>

              <div>
                <label htmlFor="recipe-import-text" className={labelClass}>
                  {t.importTextLabel}
                </label>

                <textarea
                  id="recipe-import-text"
                  value={importText}
                  onChange={(event) => setImportText(event.target.value)}
                  placeholder={t.importTextPlaceholder}
                  rows={5}
                  disabled={importingKind !== null}
                  className={`${inputClass} mt-2 resize-y`}
                />

                <button
                  type="button"
                  onClick={() => void handleImport("text")}
                  disabled={importingKind !== null}
                  className="mt-3 inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-900 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-stone-800 disabled:opacity-70 dark:bg-white dark:text-stone-900 dark:hover:bg-stone-200"
                >
                  {importingKind === "text" ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Sparkles size={16} />
                  )}
                  {importingKind === "text" ? t.importing : t.importTextButton}
                </button>
              </div>
            </div>

            {importError && (
              <p
                role="alert"
                className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
              >
                {importError}
              </p>
            )}

            {importBusy && retryImportRef.current && (
              <button
                type="button"
                onClick={() => retryImportRef.current?.()}
                disabled={importingKind !== null}
                className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-orange-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-800 disabled:opacity-70"
              >
                {importingKind !== null ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <RefreshCw size={16} />
                )}
                {t.importRetry}
              </button>
            )}

            {importedSource && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
                <p className="font-semibold">
                  {importedSource === "page"
                    ? t.importFilledPage
                    : importedSource === "video"
                      ? t.importFilledVideo
                      : t.importFilledText}
                  {importServings
                    ? ` · ${t.importServingsLabel}: ${importServings}`
                    : ""}
                </p>

                <p className="mt-1 leading-6">{t.importCaution}</p>
              </div>
            )}
          </section>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <section className={sectionClass}>
            <h2 className="text-lg font-bold text-stone-950 dark:text-white">
              {t.basics}
            </h2>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="recipe-title" className={labelClass}>
                  {t.titleLabel}
                </label>

                <input
                  id="recipe-title"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={t.titlePlaceholder}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="recipe-description" className={labelClass}>
                  {t.descriptionLabel}
                </label>

                <textarea
                  id="recipe-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={t.descriptionPlaceholder}
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div>
                <label htmlFor="recipe-category" className={labelClass}>
                  {t.categoryLabel}
                </label>

                <select
                  id="recipe-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className={inputClass}
                >
                  <option value="">{t.categoryPlaceholder}</option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="recipe-cuisine" className={labelClass}>
                  {t.cuisineLabel}
                </label>

                <select
                  id="recipe-cuisine"
                  value={cuisineId}
                  onChange={(event) => setCuisineId(event.target.value)}
                  className={inputClass}
                >
                  <option value="">{t.cuisinePlaceholder}</option>

                  {cuisines.map((cuisine) => (
                    <option key={cuisine.id} value={cuisine.id}>
                      {cuisine.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-lg font-bold text-stone-950 dark:text-white">
              {t.details}
            </h2>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="recipe-difficulty" className={labelClass}>
                  {t.difficultyLabel}
                </label>

                <select
                  id="recipe-difficulty"
                  value={difficulty}
                  onChange={(event) =>
                    setDifficulty(event.target.value as RecipeDifficulty)
                  }
                  className={inputClass}
                >
                  <option value="Easy">{t.difficultyEasy}</option>
                  <option value="Medium">{t.difficultyMedium}</option>
                  <option value="Hard">{t.difficultyHard}</option>
                </select>
              </div>

              <div>
                <label htmlFor="recipe-time" className={labelClass}>
                  {t.cookingTimeLabel}
                </label>

                <input
                  id="recipe-time"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={cookingTime}
                  onChange={(event) => setCookingTime(event.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="recipe-servings" className={labelClass}>
                  {t.servingsLabel}
                </label>

                <input
                  id="recipe-servings"
                  type="number"
                  min={1}
                  max={100}
                  inputMode="numeric"
                  value={servings}
                  onChange={(event) => setServings(event.target.value)}
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                  {t.servingsHint}
                </p>
              </div>
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-lg font-bold text-stone-950 dark:text-white">
              {t.coverLabel}
            </h2>

            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500 sm:w-48">
                {coverImage ? (
                  <img
                    src={coverImage}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus size={26} />
                )}
              </div>

              <div className="flex-1 space-y-3">
                <input
                  ref={coverInputRef}
                  type="file"
                  id="recipe-cover-upload"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={t.coverUpload}
                  className="sr-only"
                  onChange={(event) =>
                    void handleCoverUpload(event.target.files?.[0])
                  }
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={isUploadingCover}
                    className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-200"
                  >
                    {isUploadingCover ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <Upload size={16} />
                    )}
                    {isUploadingCover ? t.uploading : t.upload}
                  </button>

                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage("")}
                      className="rounded-xl px-3 py-2.5 text-sm font-semibold text-stone-500 transition hover:text-red-600 dark:text-stone-400 dark:hover:text-red-400"
                    >
                      {t.removeCover}
                    </button>
                  )}
                </div>

                <div>
                  <label htmlFor="recipe-cover-url" className={labelClass}>
                    {t.imageUrlLabel}
                  </label>

                  <input
                    id="recipe-cover-url"
                    type="url"
                    value={coverImage}
                    onChange={(event) => setCoverImage(event.target.value)}
                    placeholder={t.imageUrlPlaceholder}
                    className={inputClass}
                  />
                </div>

                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {t.coverHint}
                </p>
              </div>
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-lg font-bold text-stone-950 dark:text-white">
              {t.ingredientsTitle}
            </h2>

            <div className="mt-6 space-y-3">
              {ingredients.map((row) => (
                <div key={row.key} className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={row.name}
                    onChange={(event) =>
                      updateIngredient(row.key, "name", event.target.value)
                    }
                    placeholder={t.ingredientNamePlaceholder}
                    aria-label={t.ingredientName}
                    className={`${inputClass} sm:flex-1`}
                  />

                  <input
                    type="text"
                    value={row.quantity}
                    onChange={(event) =>
                      updateIngredient(row.key, "quantity", event.target.value)
                    }
                    placeholder={t.ingredientQuantityPlaceholder}
                    aria-label={t.ingredientQuantity}
                    className={`${inputClass} sm:w-48`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setIngredients((current) =>
                        current.length === 1
                          ? [emptyIngredient()]
                          : current.filter((item) => item.key !== row.key),
                      )
                    }
                    aria-label={t.removeIngredient}
                    className="inline-flex h-12 items-center justify-center rounded-2xl border border-stone-200 px-4 text-stone-500 transition hover:border-red-300 hover:text-red-600 dark:border-stone-700 dark:text-stone-400 dark:hover:border-red-800 dark:hover:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setIngredients((current) => [...current, emptyIngredient()])
              }
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
            >
              <Plus size={16} />
              {t.addIngredient}
            </button>
          </section>

          <section className={sectionClass}>
            <h2 className="text-lg font-bold text-stone-950 dark:text-white">
              {t.stepsTitle}
            </h2>

            <div className="mt-6">
              <label htmlFor="recipe-instructions" className={labelClass}>
                {t.instructionsLabel}
              </label>

              <textarea
                id="recipe-instructions"
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder={t.instructionsPlaceholder}
                rows={8}
                className={`${inputClass} resize-y font-mono text-[13px] leading-6`}
              />

              <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                {t.instructionsHint}
              </p>
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-lg font-bold text-stone-950 dark:text-white">
              {t.mediaTitle}
            </h2>

            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              {t.galleryHint}
            </p>

            {media.length > 0 && (
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {media.map((row) => (
                  <li
                    key={row.key}
                    className="relative overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800"
                  >
                    <img
                      src={row.url}
                      alt=""
                      className="h-32 w-full object-cover"
                      loading="lazy"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setMedia((current) =>
                          current.filter((item) => item.key !== row.key),
                        )
                      }
                      aria-label={t.removeMedia}
                      className="absolute end-2 top-2 rounded-full bg-white/90 p-2 text-stone-700 shadow transition hover:text-red-600 dark:bg-stone-900/90 dark:text-stone-200 dark:hover:text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                type="url"
                value={mediaUrl}
                onChange={(event) => setMediaUrl(event.target.value)}
                placeholder={t.imageUrlPlaceholder}
                aria-label={t.galleryLabel}
                className={`${inputClass} sm:flex-1`}
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addMediaUrl}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
                >
                  <Plus size={16} />
                  {t.addMedia}
                </button>

                <input
                  ref={galleryInputRef}
                  type="file"
                  id="recipe-gallery-upload"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={t.galleryUpload}
                  className="sr-only"
                  onChange={(event) =>
                    void handleGalleryUpload(event.target.files?.[0])
                  }
                />

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={isUploadingGallery}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-orange-300 hover:text-orange-700 disabled:opacity-60 dark:border-stone-700 dark:text-stone-200"
                >
                  {isUploadingGallery ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Upload size={16} />
                  )}
                  {isUploadingGallery ? t.uploading : t.upload}
                </button>
              </div>
            </div>
          </section>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-2xl bg-orange-700 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-orange-800 disabled:opacity-70"
            >
              {isSaving && <LoaderCircle size={16} className="animate-spin" />}
              {isSaving ? t.saving : t.save}
            </button>

            <Link
              to="/chef/recipes"
              className="rounded-2xl border border-stone-300 px-6 py-3.5 text-sm font-semibold text-stone-700 transition hover:border-orange-400 hover:text-orange-700 dark:border-stone-700 dark:text-stone-200 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
            >
              {t.cancel}
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}

export default RecipeFormPage;
