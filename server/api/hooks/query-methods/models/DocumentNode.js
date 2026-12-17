const createOne = (values) => DocumentNode.create({ ...values }).fetch();

const getAll = () => DocumentNode.find().sort('id');

const getOneById = (id) => DocumentNode.findOne(id);

const updateOne = (criteria, values) => DocumentNode.updateOne(criteria).set({ ...values });

const deleteByIds = (ids) =>
  DocumentNode.destroy({
    id: ids,
  }).fetch();

module.exports = {
  createOne,
  getAll,
  getOneById,
  updateOne,
  deleteByIds,
};
