interface CardImageSources {
  src: string;
  srcSet?: string;
  sizes?: string;
}

const CARD_WIDTHS = [400, 640, 800];

const CARD_SIZES =
  "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw";

const TILE_WIDTHS = [128, 256, 384];

const TILE_SIZES = "(min-width: 640px) 144px, 128px";

/** External hosts we must not proxy: our own backend and local files. */
function isProxyableRemoteUrl(url: URL): boolean {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return false;
  }

  const host = url.hostname;

  return !(
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".vercel.app")
  );
}

/**
 * CDNs that reject the image proxy server-side (Dotdash "/thmb/" paths).
 * Serve the original URL instead of a broken proxied request.
 */
function blocksImageProxy(url: URL): boolean {
  return url.pathname.startsWith("/thmb/");
}

/** Resize any remote image through the free images.weserv.nl proxy. */
function withProxyWidth(imageUrl: string, width: number): string {
  return `https://images.weserv.nl/?url=${encodeURIComponent(
    imageUrl,
  )}&w=${width}&q=70&output=webp`;
}

function withWidth(imageUrl: string, width: number): string {
  const url = new URL(imageUrl);

  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "max");
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", "70");

  return url.toString();
}

/** Square crop of a remote image through the proxy (for square tiles). */
function withProxySquare(imageUrl: string, size: number): string {
  return `https://images.weserv.nl/?url=${encodeURIComponent(
    imageUrl,
  )}&w=${size}&h=${size}&fit=cover&q=70&output=webp`;
}

function withSquareCrop(imageUrl: string, size: number): string {
  const url = new URL(imageUrl);

  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "crop");
  url.searchParams.set("w", String(size));
  url.searchParams.set("h", String(size));
  url.searchParams.set("q", "70");

  return url.toString();
}

/** Small, responsive versions of a recipe image for cards and grids. */
export function getCardImageSources(imageUrl: string): CardImageSources {
  try {
    const url = new URL(imageUrl);

    if (url.hostname === "images.unsplash.com") {
      return {
        src: withWidth(imageUrl, 640),
        srcSet: CARD_WIDTHS.map(
          (w) => `${withWidth(imageUrl, w)} ${w}w`,
        ).join(", "),
        sizes: CARD_SIZES,
      };
    }

    if (isProxyableRemoteUrl(url) && !blocksImageProxy(url)) {
      return {
        src: withProxyWidth(imageUrl, 640),
        srcSet: CARD_WIDTHS.map(
          (w) => `${withProxyWidth(imageUrl, w)} ${w}w`,
        ).join(", "),
        sizes: CARD_SIZES,
      };
    }

    return { src: imageUrl };
  } catch {
    return { src: imageUrl };
  }
}

/** Small square versions of a category image for the category tiles. */
export function getTileImageSources(imageUrl: string): CardImageSources {
  try {
    const url = new URL(imageUrl);

    if (url.hostname === "images.unsplash.com") {
      return {
        src: withSquareCrop(imageUrl, 256),
        srcSet: TILE_WIDTHS.map(
          (w) => `${withSquareCrop(imageUrl, w)} ${w}w`,
        ).join(", "),
        sizes: TILE_SIZES,
      };
    }

    if (isProxyableRemoteUrl(url) && !blocksImageProxy(url)) {
      return {
        src: withProxySquare(imageUrl, 256),
        srcSet: TILE_WIDTHS.map(
          (w) => `${withProxySquare(imageUrl, w)} ${w}w`,
        ).join(", "),
        sizes: TILE_SIZES,
      };
    }

    return { src: imageUrl };
  } catch {
    return { src: imageUrl };
  }
}

/** Avatar images: request a smaller file from hosts that support size params. */
export function getAvatarImageSrc(imageUrl: string, size: number): string {
  try {
    const url = new URL(imageUrl);

    if (url.hostname === "i.pravatar.cc") {
      return `https://i.pravatar.cc/${size}${url.search}`;
    }

    if (isProxyableRemoteUrl(url)) {
      return `https://images.weserv.nl/?url=${encodeURIComponent(
        imageUrl,
      )}&w=${size}&h=${size}&fit=cover&q=70&output=webp`;
    }
  } catch {
    // fall through
  }

  return imageUrl;
}

/**
 * One image URL at a size a search engine or a link preview can use, through
 * the same proxy the cards use so the schema never points at a host we do not
 * serve the rest of the page from.
 */
export function getSchemaImageUrl(imageUrl: string, width = 1200): string {
  try {
    const url = new URL(imageUrl);

    if (url.hostname === "images.unsplash.com") {
      return withWidth(imageUrl, width);
    }

    if (isProxyableRemoteUrl(url) && !blocksImageProxy(url)) {
      return withProxyWidth(imageUrl, width);
    }

    return imageUrl;
  } catch {
    return imageUrl;
  }
}
