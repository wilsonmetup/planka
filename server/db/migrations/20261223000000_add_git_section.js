// "Git" section: repositories on the server and Markdown comments on their commits.

module.exports.up = async (knex) => {
  await knex.schema.createTable('git_repository', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('created_by_user_id');
    table.text('name').notNullable();
    table.text('path').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.unique('path');
  });

  await knex.schema.createTable('git_comment', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));
    table.bigInteger('repository_id').notNullable();
    table.bigInteger('user_id');
    table.text('commit_hash').notNullable();
    table.text('text').notNullable();
    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);
    table.index(['repository_id', 'commit_hash']);
  });
};

module.exports.down = async (knex) => {
  await knex.schema.dropTable('git_comment');
  await knex.schema.dropTable('git_repository');
};
