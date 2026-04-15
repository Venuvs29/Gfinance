const Datastore = require('nedb-promises');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const admins = Datastore.create({ filename: path.join(dataDir, 'admins.db'), autoload: true });
const users = Datastore.create({ filename: path.join(dataDir, 'users.db'), autoload: true });

// Ensure unique indexes
admins.ensureIndex({ fieldName: 'email', unique: true });
admins.ensureIndex({ fieldName: 'phone', unique: true });

module.exports = { admins, users };
