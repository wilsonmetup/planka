// Node of the shared document tree: a folder, a markdown file, or an uploaded image, PDF or HTML page, visible to every user.

const Types = {
  FOLDER: 'folder',
  MARKDOWN: 'markdown',
  IMAGE: 'image',
  PDF: 'pdf',
  HTML: 'html',
};

const STORED_FILE_TYPES = [Types.IMAGE, Types.PDF, Types.HTML];

module.exports = {
  Types,
  STORED_FILE_TYPES,

  attributes: {
    type: {
      type: 'string',
      isIn: Object.values(Types),
      required: true,
    },
    name: {
      type: 'string',
      required: true,
    },
    content: {
      type: 'string',
      allowNull: true,
    },
    extension: {
      type: 'string',
      allowNull: true,
    },
    mimeType: {
      type: 'string',
      allowNull: true,
      columnName: 'mime_type',
    },
    size: {
      type: 'string',
      allowNull: true,
    },
    parentId: {
      type: 'string',
      allowNull: true,
      columnName: 'parent_id',
    },
    createdByUserId: {
      type: 'string',
      allowNull: true,
      columnName: 'created_by_user_id',
    },
  },

  tableName: 'document_node',
};
