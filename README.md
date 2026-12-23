# iPhone test app

A small app without connection to any server of ours. It tests on a real iPhone whether location, Health, calendar, alarms,
messages and signing keys work in the background and while the phone is locked. Results stay on the phone until
the user copies the report. The only network request goes to a public Apple test page.

The app is built by `.github/workflows/probe.yml` and published as an unsigned prerelease.
