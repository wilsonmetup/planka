const createOne = (values) => GuideAttachment.create({ ...values }).fetch();

const getByPageId = (pageId) => GuideAttachment.find({ pageId }).sort('id');

const deleteOne = (criteria) => GuideAttachment.destroyOne(criteria);

const deleteByPageIds = (pageIds) => GuideAttachment.destroy({ pageId: pageIds }).fetch();

module.exports = {
  createOne,
  getByPageId,
  deleteOne,
  deleteByPageIds,
};
