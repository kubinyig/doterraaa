require('dotenv').config()
const { Sequelize, DataTypes } = require("sequelize")
const sequelize = new Sequelize(
    process.env.DB_NAME, 
    "root",
    "Mrmedic110",
    {
        dialect: process.env.DB_DIALECT,
        host: process.env.DB_HOST
    }
);



const user = sequelize.define('user', {
	id: {
		type: DataTypes.INTEGER,
		primaryKey: true,
		autoIncrement: true
	},
	name: {
		type: DataTypes.STRING,
		allowNull: false
	},
	email: {
		type: DataTypes.STRING,
		allowNull: false
	},
	password: {
		type: DataTypes.STRING,
		allowNull: false
	},
    role:{
        type:DataTypes.STRING,
		allowNull:false,
		defaultValue:'visitor'
    }
})

const emailRequests = sequelize.define('emailrequests', {
	name:DataTypes.STRING,
	email:{
		unique:true,
		type:DataTypes.STRING
	}
})

const eduData = sequelize.define('edudata', {
	ingredients:DataTypes.STRING,
	effects:DataTypes.STRING,
	usage_timing:DataTypes.STRING,
	instructions:DataTypes.STRING,
	message:DataTypes.STRING,
	image_url:DataTypes.STRING,
})

exports.Users = user
exports.EmailRequests = emailRequests
exports.EduData = eduData
