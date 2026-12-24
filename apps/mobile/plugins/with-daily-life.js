const fs = require("node:fs");
const path = require("node:path");
const { IOSConfig, withDangerousMod, withXcodeProject } = require("expo/config-plugins");

const FILE = "DailyLifeIntents.swift";

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withIntentsFile = (config) =>
  withDangerousMod(config, [
    "ios",
    (mod) => {
      const directory = path.join(mod.modRequest.platformProjectRoot, mod.modRequest.projectName ?? "");
      fs.copyFileSync(path.join(__dirname, "daily-life", FILE), path.join(directory, FILE));
      return mod;
    },
  ]);

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withIntentsInApp = (config) =>
  withXcodeProject(config, (mod) => {
    const projectName = mod.modRequest.projectName;
    if (!projectName) throw new Error("Daily life needs the name of the Xcode project.");
    const filepath = `${projectName}/${FILE}`;
    if (mod.modResults.hasFile(filepath)) return mod;
    mod.modResults = IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
      filepath,
      groupName: projectName,
      project: mod.modResults,
    });
    return mod;
  });

/** @type {import('expo/config-plugins').ConfigPlugin} */
module.exports = (config) => withIntentsInApp(withIntentsFile(config));
