import { defineMessages } from "../../message";

export const messages = defineMessages("computerReporter", {
  "computerReporter.title": "This computer",
  "computerReporter.loadFailed": "The settings of this computer did not load.",
  "computerReporter.changeFailed": "The change was not saved.",
  "computerReporter.server.title": "Send the state of this computer to",
  "computerReporter.server.description":
    "Agents there see it only if you give them access. It works while OpenBot runs. To keep it on with the window closed, turn on “Keep OpenBot running in the background” in Settings.",
  "computerReporter.server.off": "Nowhere",
  "computerReporter.value.presence": "In use, idle, locked or asleep",
  "computerReporter.value.battery": "Battery",
  "computerReporter.value.app": "App in front and full screen",
  "computerReporter.value.title": "Window title",
  "computerReporter.value.titleDetail":
    "It can show private text, such as the subject of an email or the page open in Chrome.",
  "computerReporter.value.tabs": "Open tabs of the OpenBot browser",
  "computerReporter.value.call": "Microphone or camera in use",
  "computerReporter.actions.title": "What agents may do here",
  "computerReporter.actions.off": "Nothing",
  "computerReporter.actions.folders": "Chosen folders and links",
  "computerReporter.actions.everything": "Everything",
  "computerReporter.actions.offDetail": "Agents get no extra way to use this computer.",
  "computerReporter.actions.foldersDetail":
    "Agents with access can find, read and open documents in the folders below, and open links, also in a routine.",
  "computerReporter.actions.everythingDetail":
    "Agents with access can run commands, change files and use apps, also in a routine. An email with a hidden instruction could make an agent do something on this computer.",
  "computerReporter.folders.title": "Chosen folders",
  "computerReporter.folders.none": "No folder chosen",
  "computerReporter.folders.add": "Add folder",
  "computerReporter.folders.remove": "Remove {folder}",
});
