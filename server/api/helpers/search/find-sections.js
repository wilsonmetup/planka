// The three sections that best match inside each found text, with the marks around the matched words.

const {
  MARK_START,
  MARK_STOP,
  cleanMarkdown,
  getMarkedRanges,
  pickExcerpt,
  pickPreview,
  splitSections,
} = require('../../../utils/search');

const SECTIONS_LIMIT = 3;
const HEADLINE_OPTIONS = `StartSel="${MARK_START}",StopSel="${MARK_STOP}",HighlightAll=true`;

const QUERY = `
  WITH section AS (
    SELECT s.*, planka_search_vector(s.title, s.body) AS vector
    FROM jsonb_to_recordset($1::jsonb) AS s(item int, idx int, title text, body text)
  ), ranked AS (
    SELECT item, idx, title, body, row_number() OVER (
      PARTITION BY item
      ORDER BY vector @@ $2::tsquery DESC, ts_rank(vector, $3::tsquery, 1) DESC, idx
    ) AS place
    FROM section
    WHERE vector @@ $3::tsquery
  )
  SELECT item, idx,
    ts_headline('planka_italian', planka_search_text(title), $3::tsquery, $4) AS title_stem,
    ts_headline('planka_exact', planka_search_text(title), $3::tsquery, $4) AS title_exact,
    ts_headline('planka_italian', planka_search_text(body), $3::tsquery, $4) AS body_stem,
    ts_headline('planka_exact', planka_search_text(body), $3::tsquery, $4) AS body_exact
  FROM ranked
  WHERE place <= ${SECTIONS_LIMIT}
  ORDER BY item, place
`;

module.exports = {
  inputs: {
    contents: {
      type: 'ref',
      required: true,
    },
    queries: {
      type: 'ref',
      required: true,
    },
  },

  async fn({ contents, queries }) {
    const sections = contents.map((content) =>
      splitSections(content).map((section) => ({ ...section, body: cleanMarkdown(section.body) })),
    );

    const input = sections.flatMap((items, item) =>
      items.map(({ title, body }, idx) => ({ item, idx, title, body })),
    );

    const { rows } = await sails.sendNativeQuery(QUERY, [
      JSON.stringify(input),
      queries.all,
      queries.any,
      HEADLINE_OPTIONS,
    ]);

    const result = contents.map(() => []);

    rows.forEach((row) => {
      const { title, occurrence, body } = sections[row.item][row.idx];
      const titleRanges = getMarkedRanges(title, [row.title_stem, row.title_exact]);
      const bodyRanges = getMarkedRanges(body, [row.body_stem, row.body_exact]);

      result[row.item].push({
        title,
        occurrence,
        titleParts: pickPreview(title, titleRanges),
        excerpt: pickExcerpt(body, bodyRanges),
        preview: pickPreview(body, bodyRanges),
      });
    });

    return result;
  },
};
