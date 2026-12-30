// Links between the pages of "Guide", filled in for the texts already published.

const { extractPageIds } = require('../../utils/guides');

module.exports.up = async (knex) => {
  await knex.schema.createTable('guide_page_link', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('page_id').notNullable();
    table.bigInteger('linked_page_id').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.unique(['page_id', 'linked_page_id']);
    table.index('linked_page_id');
  });

  const pages = await knex('guide_page').select('id', 'content');
  const ids = new Set(pages.map(({ id }) => id));

  const links = pages.flatMap(({ id, content }) =>
    extractPageIds(content)
      .filter((linkedId) => linkedId !== id && ids.has(linkedId))
      .map((linkedId) => ({
        page_id: id,
        linked_page_id: linkedId,
        created_at: new Date().toISOString(),
      })),
  );

  await knex.batchInsert('guide_page_link', links);
};

module.exports.down = (knex) => knex.schema.dropTable('guide_page_link');
