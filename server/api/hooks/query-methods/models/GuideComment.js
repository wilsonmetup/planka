const createOne = (values) => GuideComment.create({ ...values }).fetch();

const getByPageId = (pageId) => GuideComment.find({ pageId }).sort('id');

const getOneById = (id) => GuideComment.findOne(id);

const deleteOne = (criteria) => GuideComment.destroyOne(criteria);

const deleteByPageIds = (pageIds) => GuideComment.destroy({ pageId: pageIds }).fetch();

module.exports = {
  createOne,
  getByPageId,
  getOneById,
  deleteOne,
  deleteByPageIds,
};
