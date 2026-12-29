// Trash of the shared documentation ("Guide"): only what was trashed is marked, its descendants are hidden with it.

module.exports.up = async (knex) => {
  await knex.schema.alterTable('guide_space', (table) => {
    table.timestamp('deleted_at', true);
    table.bigInteger('deleted_by_user_id');
  });

  await knex.schema.alterTable('guide_page', (table) => {
    table.timestamp('deleted_at', true);
    table.bigInteger('deleted_by_user_id');
  });
};

module.exports.down = async (knex) => {
  await knex.schema.alterTable('guide_page', (table) => {
    table.dropColumns('deleted_at', 'deleted_by_user_id');
  });

  await knex.schema.alterTable('guide_space', (table) => {
    table.dropColumns('deleted_at', 'deleted_by_user_id');
  });
};
