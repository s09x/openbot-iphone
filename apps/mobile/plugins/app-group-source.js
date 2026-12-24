const fs = require("node:fs");
const path = require("node:path");

const SOURCE = path.join(__dirname, "../modules/app-group/ios/AppGroup.swift");

/** @param {string} directory @param {string} name */
module.exports.copyAppGroup = (directory, name) => fs.copyFileSync(SOURCE, path.join(directory, name));
