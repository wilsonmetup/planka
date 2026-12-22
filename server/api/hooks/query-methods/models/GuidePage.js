const createOne = (values) => GuidePage.create({ ...values }).fetch();

const getAll = () => GuidePage.find().sort('id');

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
