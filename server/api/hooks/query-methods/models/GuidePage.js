const TREE_ATTRIBUTES = [
  'id',
  'spaceId',
  'parentId',
  'title',
  'version',
  'labels',
  'deletedAt',
  'deletedByUserId',
  'createdAt',
  'updatedAt',
];

const createOne = (values) => GuidePage.create({ ...values }).fetch();

// Without the texts, which can be large.
const getAll = () => GuidePage.find({ select: TREE_ATTRIBUTES }).sort('id');

const getOneById = (id) => GuidePage.findOne(id);

const updateOne = (criteria, values) => GuidePage.updateOne(criteria).set({ ...values });

const deleteByIds = (ids) => GuidePage.destroy({ id: ids }).fetch();

module.exports = {
  createOne,
  getAll,
  getOneById,
  updateOne,
  deleteByIds,
};
