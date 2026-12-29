// Files attached to the pages of the shared documentation ("Guide").

module.exports.up = async (knex) => {
  await knex.schema.createTable('guide_attachment', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('page_id').notNullable();
    table.bigInteger('user_id');
    table.text('name').notNullable();
    table.text('extension').notNullable();
    table.integer('size').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.index('page_id');
  });
};

module.exports.down = async (knex) => {
  await knex.schema.dropTable('guide_attachment');
};
