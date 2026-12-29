// Images are shared by address: one goes away only when no text mentions it anymore.

const TEXT_COLUMNS = [
  ['guide_page', 'content'],
  ['guide_page_version', 'content'],
  ['guide_comment', 'text'],
  ['document_node', 'content'],
  ['git_comment', 'text'],
  ['card', 'description'],
  ['comment', 'text'],
];

const QUERY = `SELECT ${TEXT_COLUMNS.map(
  ([table, column]) => `EXISTS (SELECT 1 FROM "${table}" WHERE "${column}" LIKE $1)`,
).join(' OR ')} AS is_used`;

module.exports = {
  inputs: {
    dirs: {
      type: 'json',
      required: true,
    },
  },

  async fn({ dirs }) {
    const fileManager = sails.hooks['file-manager'].getInstance();

    // eslint-disable-next-line no-restricted-syntax
    for (const dir of dirs) {
      // eslint-disable-next-line no-await-in-loop
      const { rows } = await sails.sendNativeQuery(QUERY, [`%${dir}%`]);

      if (!rows[0].is_used) {
        // eslint-disable-next-line no-await-in-loop
        await fileManager
          .deleteDir(`${sails.config.custom.documentFilesPathSegment}/${dir}`)
          .catch((error) => sails.log.warn(error.stack));
      }
    }
  },
};
