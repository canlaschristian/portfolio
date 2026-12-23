/*
 * Stand-in for media queries. The real answers of jsdom depend on a window that has no size; here
 * a test says which queries match, and can change its mind later.
 */

const matching = new Set<string>();
const lists: FakeMediaQueryList[] = [];

class FakeMediaQueryList extends EventTarget implements MediaQueryList {
  onchange = null;

  constructor(readonly media: string) {
    super();
    lists.push(this);
  }

  get matches(): boolean {
    return matching.has(this.media);
  }

  addListener(): void {
    // Only there because the type asks for it.
  }

  removeListener(): void {
    // Only there because the type asks for it.
  }
}

/** Every module of the page asks for the same few queries, so they can share the answers. */
export function fakeMatchMedia(query: string): MediaQueryList {
  return lists.find(({ media }) => media === query) ?? new FakeMediaQueryList(query);
}

/** From now on exactly these queries match. Whoever listens to one that changes is told. */
export function useMedia(...queries: readonly string[]): void {
  const before = lists.map(({ matches }) => matches);
  matching.clear();
  queries.forEach((query) => matching.add(query));
  lists.forEach((list, i) => {
    if (list.matches !== before[i]) {
      list.dispatchEvent(new Event('change'));
    }
  });
}
