const createOne = (values) => GuideSpace.create({ ...values }).fetch();

const getAll = () => GuideSpace.find().sort('id');

const getOneById = (id) => GuideSpace.findOne(id);

const updateOne = (criteria, values) => GuideSpace.updateOne(criteria).set({ ...values });

const deleteOne = (criteria) => GuideSpace.destroyOne(criteria);

module.exports = {
  createOne,
  getAll,
  getOneById,
  updateOne,
  deleteOne,
};
