const createOne = (values) => GuidePageCard.create({ ...values }).fetch();

const getByPageId = (pageId) => GuidePageCard.find({ pageId }).sort('id');

const deleteOne = (criteria) => GuidePageCard.destroyOne(criteria);

const deleteByPageIds = (pageIds) => GuidePageCard.destroy({ pageId: pageIds }).fetch();

module.exports = {
  createOne,
  getByPageId,
  deleteOne,
  deleteByPageIds,
};
