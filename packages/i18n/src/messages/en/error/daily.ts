import { defineMessages } from "../../../message";

export const messages = defineMessages("error.daily", {
  "error.daily.notReady": "Daily life is not available on this server right now.",
  "error.daily.updateServer": "Update the server to use daily life.",
  "error.daily.address": "Enter an address that starts with https:// and has no path.",
  "error.daily.entryGone": "This entry does not exist anymore.",
  "error.daily.noPhone": "No iPhone is connected to this server.",
  "error.daily.barkServer": "Enter the address of your Bark server. It starts with https://.",
  "error.daily.barkDeviceKey": "Enter the device key that the Bark app shows.",
  "error.daily.barkUnreachable": "The Bark server cannot be reached. Check its address.",
  "error.daily.barkRefused": "The Bark server did not accept the message. Check the device key.",
  "error.daily.resultUnreadable": "The server could not read the answer of the iPhone.",
  "error.daily.invalid": "This daily life request is not valid.",
  "error.daily.tooManyExceptions": "An agent can have at most {limit} exceptions. Remove one first.",
  "error.daily.onPhone": "The iPhone cannot check this event or condition by itself.",
});
