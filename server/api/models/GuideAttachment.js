// File attached to a documentation page; its content is in the file storage.

module.exports = {
  attributes: {
    name: {
      type: 'string',
      required: true,
    },
    extension: {
      type: 'string',
      required: true,
    },
    size: {
      type: 'number',
      required: true,
    },
    pageId: {
      type: 'string',
      required: true,
      columnName: 'page_id',
    },
    userId: {
      type: 'string',
      allowNull: true,
      columnName: 'user_id',
    },
  },

  tableName: 'guide_attachment',
};
