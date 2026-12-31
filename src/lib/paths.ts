/** "/resolveops/", "resolveops" and "/resolveops" all become "/resolveops". "/" and blank become "". */
export function normaliseBasePath(value: string | undefined) {
  const trimmed = (value || "").trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}` : "";
}

export const BASE_PATH = normaliseBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

/**
 * Full browser path for fetch and window.location, which do not add the base path themselves.
 * Next.js Link, redirect and router add it automatically, so do not use this with them.
 */
export function appUrl(path: string, base = BASE_PATH) {
  const clean = path.replace(/^\/+|\/+$/g, "");
  return clean ? `${base}/${clean}/` : `${base}/`;
}
