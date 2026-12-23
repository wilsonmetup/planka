const createOne = (values) => GitRepository.create({ ...values }).fetch();

const getAll = () => GitRepository.find().sort('id');

const getOneById = (id) => GitRepository.findOne(id);

const getOneByPath = (path) => GitRepository.findOne({ path });

const deleteOne = (criteria) => GitRepository.destroyOne(criteria);

module.exports = {
  createOne,
  getAll,
  getOneById,
  getOneByPath,
  deleteOne,
};
