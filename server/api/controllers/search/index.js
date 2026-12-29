// Text search over the two sections that every user can read: "Guide" (without its trash) and "Document".

const { buildQueries, extractWords } = require('../../../utils/search');

const ITEMS_LIMIT = 20;

const WORDS_QUERY = `
  SELECT to_tsquery('planka_italian', word)::text AS stem,
    to_tsquery('planka_exact', CASE WHEN place = $2::int THEN word || ':*' ELSE word END)::text AS exact
  FROM unnest(string_to_array($1, ' ')) WITH ORDINALITY AS w(word, place)
  ORDER BY place
`;

const ITEMS_QUERY = `
  WITH found AS (
    SELECT 'guide' AS type, id, title, NULL AS node_type, content, updated_at, created_at,
      ts_rank(search_vector, $1::tsquery, 1) AS rank
    FROM guide_page
    WHERE search_vector @@ $1::tsquery AND id = ANY(string_to_array($2, ',')::bigint[])
    UNION ALL
    SELECT 'document', id, name, type, content, updated_at, created_at,
      ts_rank(search_vector, $1::tsquery, 1)
    FROM document_node
    WHERE search_vector @@ $1::tsquery
  )
  SELECT type, id::text AS id, title, node_type, content,
    coalesce(updated_at, created_at) AS changed_at, count(*) OVER () AS total
  FROM found
  ORDER BY rank DESC, type, id
  LIMIT ${ITEMS_LIMIT}
`;

const buildPath = (nodes, id) => {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const path = [];

  for (
    let node = nodeById.get(nodeById.get(id).parentId);
    node && path.length < 64;
    node = nodeById.get(node.parentId)
  ) {
    path.unshift(node.name);
  }

  return path;
};

module.exports = {
  inputs: {
    query: {
      type: 'string',
      maxLength: 200,
      required: true,
    },
  },

  async fn(inputs) {
    const words = extractWords(inputs.query);
    const empty = { items: [], total: 0 };

    if (words.join('').length < 2) {
      return empty;
    }

    const { rows: wordRows } = await sails.sendNativeQuery(WORDS_QUERY, [
      words.join(' '),
      words.length,
    ]);

    const queries = buildQueries(wordRows);

    if (!queries) {
      return empty;
    }

    const { spaces, pages } = await sails.helpers.guides.getTree();

    const { rows } = await sails.sendNativeQuery(ITEMS_QUERY, [
      queries.all,
      pages.map(({ id }) => id).join(','),
    ]);

    if (rows.length === 0) {
      return empty;
    }

    const { rows: nodes } = await sails.sendNativeQuery(
      'SELECT id::text AS id, parent_id::text AS "parentId", name FROM document_node',
    );

    const pageNodes = pages.map((page) => ({ ...page, name: page.title }));
    const sections = await sails.helpers.search.findSections(_.map(rows, 'content'), queries);

    return {
      items: rows.map((row, index) => {
        const page = row.type === 'guide' && pages.find(({ id }) => id === row.id);

        return {
          type: row.type,
          id: row.id,
          title: row.title,
          nodeType: row.node_type,
          changedAt: row.changed_at,
          path: page
            ? [spaces.find(({ id }) => id === page.spaceId).name, ...buildPath(pageNodes, page.id)]
            : buildPath(nodes, row.id),
          sections: sections[index],
        };
      }),
      total: Number(rows[0].total),
    };
  },
};
