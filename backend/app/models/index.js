import { Sequelize } from "sequelize";
import sequelize from "../config/sequelizeInstance.js";
import userModel from "./user.model.js";
import sessionModel from "./session.model.js";
import listModel from "./list.model.js";

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

db.user = userModel(sequelize, Sequelize);
db.session = sessionModel(sequelize, Sequelize);
db.list = listModel(sequelize, Sequelize);

// Feature 1 — a user has many sessions; deleting a user removes their sessions.
db.user.hasMany(db.session, {
  as: "sessions",
  foreignKey: { name: "userId", allowNull: false },
  onDelete: "CASCADE",
});
db.session.belongsTo(db.user, {
  as: "user",
  foreignKey: { name: "userId", allowNull: false },
  onDelete: "CASCADE",
});

// Feature 2 — a user owns many lists; ownership never changes.
db.user.hasMany(db.list, {
  as: "lists",
  foreignKey: { name: "userId", allowNull: false },
  onDelete: "CASCADE",
});
db.list.belongsTo(db.user, {
  as: "user",
  foreignKey: { name: "userId", allowNull: false },
  onDelete: "CASCADE",
});

export default db;
