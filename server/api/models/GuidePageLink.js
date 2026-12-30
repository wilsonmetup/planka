// Link from a documentation page to another one, kept in step with the published text.

module.exports = {
  attributes: {
    pageId: {
      type: 'string',
      required: true,
      columnName: 'page_id',
    },
    linkedPageId: {
      type: 'string',
      required: true,
      columnName: 'linked_page_id',
    },
  },

  tableName: 'guide_page_link',
};
