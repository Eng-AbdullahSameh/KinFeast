import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import ThemeProvider from "./context/ThemeContext.tsx";
import LanguageProvider from "./context/LanguageContext.tsx";
import { AuthProvider } from "./context/AuthContext.tsx";
import { prefetchRecipeBySlug } from "./api/recipe-details.api";
import "./index.css";
import App from "./App.tsx";

// Start fetching recipe data before React initializes the route.
//
// `/recipes/new` is the recipe editor, not a recipe: prefetching it asked the
// API for a recipe called "new" and got a 404 on every editor load.
const RESERVED_RECIPE_SEGMENTS = new Set(["new"]);

const recipeMatch = window.location.pathname.match(
  /^\/recipes\/([^/]+)\/?$/,
);

if (recipeMatch && !RESERVED_RECIPE_SEGMENTS.has(recipeMatch[1])) {
  try {
    prefetchRecipeBySlug(
      decodeURIComponent(recipeMatch[1]),
    );
  } catch {
    // Invalid URL encoding: let the normal route handle the error.
  }
}

const router = createBrowserRouter([{ path: "*", element: <App /> }]);

// Offline support: register the service worker once the app is on screen, and
// only in production so development reloads are never served from a cache.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        registration.addEventListener("updatefound", () => {
          registration.installing?.addEventListener("statechange", (event) => {
            const worker = event.target as ServiceWorker | null;

            if (worker?.state === "installed" && navigator.serviceWorker.controller) {
              worker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
      })
      .catch(() => {
        // A failed registration must never break the page.
      });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
);
