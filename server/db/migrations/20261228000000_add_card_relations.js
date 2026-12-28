// Related cards: one row per pair, ordered by id, so the link is the same from both sides.

module.exports.up = async (knex) => {
  await knex.schema.createTable('card_relation', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('first_card_id').notNullable();
    table.bigInteger('second_card_id').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.unique(['first_card_id', 'second_card_id']);
    table.index('second_card_id');
  });
};

module.exports.down = async (knex) => {
  await knex.schema.dropTable('card_relation');
};
