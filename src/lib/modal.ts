/**
 * Makes everything on the page except `keep` (and the elements that contain it) inert, so Tab
 * and screen readers stay inside an open layer such as the game opened over the whole screen.
 * Returns a function that undoes exactly what it changed (elements already inert stay inert).
 *
 * Written against a tiny slice of the DOM so it can be tested without a browser.
 */
export interface InertNode {
  parentElement: InertNode | null;
  readonly children: ArrayLike<object>;
}

type Shuttable = { inert?: boolean };

export function shutOutside(keep: InertNode, stopAt?: InertNode | null): () => void {
  const changed: Shuttable[] = [];
  let node: InertNode = keep;
  while (node.parentElement && node !== stopAt) {
    const parent: InertNode = node.parentElement;
    for (const child of Array.from(parent.children)) {
      const sibling = child as Shuttable;
      if (child === node || sibling.inert) continue;
      sibling.inert = true;
      changed.push(sibling);
    }
    node = parent;
  }
  return () => {
    for (const el of changed) el.inert = false;
    changed.length = 0;
  };
}
