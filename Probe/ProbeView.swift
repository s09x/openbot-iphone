import SwiftUI

struct ProbeView: View {
  @State private var revision = 0
  @State private var copied = false
  @State private var tracking = LocationRecorder.shared.running

  private let changed = NotificationCenter.default.publisher(for: EventLog.changed)

  var body: some View {
    NavigationStack {
      List {
        access
        alarm
        everyday
        results
      }
      .navigationTitle("iPhone test")
      .toolbar {
        Button(copied ? "Copied" : "Copy report", systemImage: copied ? "checkmark" : "doc.on.doc") {
          UIPasteboard.general.string = Report.text()
          copied = true
        }
      }
      .onReceive(changed) { _ in
        revision += 1
        copied = false
      }
    }
  }

  private var access: some View {
    Section("1. Allow access") {
      Button("Allow everything one after another") { Task { await allowEverything() } }
      Text("Choose “Always” and “Precise” for the location.").font(.footnote).foregroundStyle(.secondary)
      Toggle("Location all day", isOn: $tracking).onChange(of: tracking) { _, on in
        if on { LocationRecorder.shared.start() } else { LocationRecorder.shared.stop() }
      }
    }
  }

  private var alarm: some View {
    Section("2. Try alarm and question") {
      Button("Alarm in 2 minutes") { Task { await AlarmProbe.ringSoon() } }
      heard(.alarmSet, .alarmHeard)
      Button("Alarm after locking") { AlarmProbe.waitsForLock = true }
      Text("Tap, then lock the iPhone. It rings about 1 minute later.").font(.footnote).foregroundStyle(.secondary)
      heard(.alarmFromBackground, .alarmFromBackgroundHeard)
      Button("Question in 30 seconds") { Task { await NotificationProbe.shared.askSoon() } }
      Button("Write a test entry into the calendar and delete it") { PersonalData.shared.writeCalendar() }
    }
  }

  private var everyday: some View {
    Section("3. Then just use the iPhone") {
      Text("Leave it locked for 15 minutes once, leave the house once, and swipe the app away once before you go out.")
        .font(.footnote)
    }
  }

  private var results: some View {
    Section("Results") {
      ForEach(Check.allCases, id: \.self) { check in
        ResultRow(title: check.title, result: Results.shared[check])
      }
    }
    .id(revision)
  }

  @ViewBuilder
  private func heard(_ set: Check, _ heard: Check) -> some View {
    if Results.shared[set]?.outcome == .passed, Results.shared[heard] == nil {
      HStack {
        Text("Did you hear it?")
        Spacer()
        Button("Yes") { Results.shared.set(heard, .passed) }.buttonStyle(.borderedProminent)
        Button("No") { Results.shared.set(heard, .failed) }.buttonStyle(.bordered)
      }
    }
  }

  private func allowEverything() async {
    SigningProbe.createKey()
    LocationRecorder.shared.requestAccess()
    LocationRecorder.shared.start()
    tracking = true
    await PersonalData.shared.requestMotion()
    await HealthProbe.shared.requestAccess()
    await PersonalData.shared.requestCalendar()
    await PersonalData.shared.requestReminders()
    await PersonalData.shared.requestContacts()
    await AlarmProbe.requestAccess()
    await NotificationProbe.shared.requestAccess()
    await BackgroundChecks.shared.measureNetwork(.network)
  }
}

private struct ResultRow: View {
  let title: LocalizedStringKey
  let result: CheckResult?

  var body: some View {
    HStack(alignment: .firstTextBaseline) {
      Image(systemName: symbol).foregroundStyle(color)
      VStack(alignment: .leading) {
        Text(title)
        if let detail = result?.detail, !detail.isEmpty {
          Text(verbatim: detail).font(.caption).foregroundStyle(.secondary)
        }
      }
    }
  }

  private var symbol: String {
    switch result?.outcome {
    case .passed: "checkmark.circle.fill"
    case .failed: "xmark.circle.fill"
    case .info: "questionmark.circle.fill"
    case nil: "circle"
    }
  }

  private var color: Color {
    switch result?.outcome {
    case .passed: .green
    case .failed: .red
    case .info: .orange
    case nil: .secondary
    }
  }
}

extension Check {
  var title: LocalizedStringKey {
    switch self {
    case .profile: "Certificate found in the app"
    case .groups: "Groups for widgets usable"
    case .keychain: "Safe storage"
    case .enclave: "Signing key"
    case .enclaveLocked: "Signing key while locked"
    case .location: "Location always and precise"
    case .leaveByUpdates: "Leaving noticed by the running location"
    case .leaveByRestarters: "Leaving noticed by the system"
    case .aliveInBackground: "App stays awake in the background"
    case .relaunchAfterSwipe: "Comes back after swiping away"
    case .relaunchAfterRestart: "Comes back after a restart"
    case .unlockSignal: "Notices unlocking"
    case .alarmSet: "Alarm can be set"
    case .alarmHeard: "Alarm heard"
    case .alarmFromBackground: "Alarm set in the background"
    case .alarmFromBackgroundHeard: "Alarm from the background heard"
    case .healthRead: "Read Health"
    case .healthLocked: "Read Health while locked"
    case .healthDelivery: "Health in the background allowed"
    case .healthWake: "Health wakes the app"
    case .calendarRead: "Read calendar"
    case .calendarWrite: "Write calendar"
    case .calendarLocked: "Read calendar while locked"
    case .reminders: "Reminders"
    case .contacts: "Contacts"
    case .contactsLocked: "Contacts while locked"
    case .motion: "Motion"
    case .network: "Internet"
    case .networkLocked: "Internet while locked"
    case .refresh: "Background refresh"
    case .urgentAllowed: "Urgent messages allowed"
    case .replyFromLockScreen: "Reply from the lock screen"
    }
  }
}
