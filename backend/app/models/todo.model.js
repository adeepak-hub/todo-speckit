export default (sequelize, Sequelize) => {
  const Todo = sequelize.define("todo", {
    id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    title: {
      type: Sequelize.STRING(255),
      allowNull: false,
    },
    completed: {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    // Feature 5 — optional calendar date (YYYY-MM-DD); null means no due date.
    dueDate: {
      type: Sequelize.DATEONLY,
      allowNull: true,
      defaultValue: null,
    },
  });

  return Todo;
};
