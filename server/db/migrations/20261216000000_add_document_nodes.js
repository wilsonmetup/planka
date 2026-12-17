// Shared document tree (folders, markdown files, images) of the local "Document" section.

module.exports.up = (knex) =>
  knex.schema.createTable('document_node', (table) => {
    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));

    table.bigInteger('parent_id');
    table.bigInteger('created_by_user_id');

    table.text('type').notNullable();
    table.text('name').notNullable();
    table.text('content');
    table.text('extension');
    table.text('mime_type');
    table.bigInteger('size');

    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);

    table.index('parent_id');
  });

module.exports.down = (knex) => knex.schema.dropTable('document_node');
