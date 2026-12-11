/** Joins the site base path and a relative path with exactly one slash between them. */
export function joinBase(base: string, path: string): string {
  const head = base.endsWith('/') ? base : `${base}/`;
  const tail = path.startsWith('/') ? path.slice(1) : path;
  return `${head}${tail}`;
}

/** Detail page for a game. */
export function gamePath(base: string, slug: string): string {
  return joinBase(base, `games/${slug}/`);
}

/** The game itself. index.html is explicit because the dev server does not resolve directory indexes in public/. */
export function playPath(base: string, slug: string): string {
  return joinBase(base, `play/${slug}/index.html`);
}

export function thumbnailPath(base: string, slug: string, file: string): string {
  return joinBase(base, `play/${slug}/${file}`);
}

export function tagPath(base: string, tag: string): string {
  return joinBase(base, `tags/${tag}/`);
}
