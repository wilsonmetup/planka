const createOne = (values) => GuidePageVersion.create({ ...values }).fetch();

const getByPageId = (pageId) => GuidePageVersion.find({ pageId }).sort('number DESC');

const getOneByPageIdAndNumber = (pageId, number) => GuidePageVersion.findOne({ pageId, number });

const deleteByPageIds = (pageIds) => GuidePageVersion.destroy({ pageId: pageIds }).fetch();

module.exports = {
  createOne,
  getByPageId,
  getOneByPageIdAndNumber,
  deleteByPageIds,
};
