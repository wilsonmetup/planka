// Pure helpers of the page tree.

export const groupByParent = (pages) =>
  pages.reduce((result, page) => {
    const key = page.parentId || 'root';
    return { ...result, [key]: [...(result[key] || []), page] };
  }, {});

export const getAncestors = (pages, page) => {
  const result = [];
  let parent = page && pages.find(({ id }) => id === page.parentId);

  while (parent && !result.includes(parent)) {
    result.unshift(parent);
    const { parentId } = parent;
    parent = pages.find(({ id }) => id === parentId);
  }

  return result;
};

export const flatten = (pages, excludedId) => {
  const groups = groupByParent(pages);

  const walk = (key, depth) =>
    (groups[key] || [])
      .filter(({ id }) => id !== excludedId)
      .flatMap((page) => [{ ...page, depth }, ...walk(page.id, depth + 1)]);

  return walk('root', 0);
};

export const matchesFilter = (page, filter) => {
  const query = filter.trim().toLowerCase();

  return (
    page.title.toLowerCase().includes(query) || page.labels.some((label) => label.includes(query))
  );
};
