export default (sequelize, Sequelize) => {
  const List = sequelize.define("list", {
    id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: Sequelize.STRING(100),
      allowNull: false,
    },
  });

  return List;
};
