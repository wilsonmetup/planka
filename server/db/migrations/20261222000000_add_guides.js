// Shared documentation ("Guide"): spaces, page tree, versions, comments and links to cards.

module.exports.up = async (knex) => {
  await knex.schema.createTable('guide_space', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('created_by_user_id');
    table.text('name').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
  });

  await knex.schema.createTable('guide_page', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('space_id').notNullable();
    table.bigInteger('parent_id');
    table.text('title').notNullable();
    table.text('content').notNullable();
    table.integer('version').notNullable();
    table.jsonb('labels').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.index('space_id');
    table.index('parent_id');
  });

  await knex.schema.createTable('guide_page_version', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('page_id').notNullable();
    table.bigInteger('user_id');
    table.integer('number').notNullable();
    table.text('title').notNullable();
    table.text('content').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.unique(['page_id', 'number']);
  });

  await knex.schema.createTable('guide_comment', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('page_id').notNullable();
    table.bigInteger('user_id');
    table.text('text').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.index('page_id');
  });

  await knex.schema.createTable('guide_page_card', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('page_id').notNullable();
    table.bigInteger('card_id').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.unique(['page_id', 'card_id']);
  });
};

module.exports.down = async (knex) => {
  await knex.schema.dropTable('guide_page_card');
  await knex.schema.dropTable('guide_comment');
  await knex.schema.dropTable('guide_page_version');
  await knex.schema.dropTable('guide_page');
  await knex.schema.dropTable('guide_space');
};
