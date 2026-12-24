import Foundation

@MainActor
final class FocusSource: PhoneSource {
  private static let longestName = 100

  let source = DailySource.focus
  private let recorder: Recorder
  private var running = false

  init(recorder: Recorder) {
    self.recorder = recorder
  }

  func permission() async -> DailyPermission {
    recorder.store.fact(.focus, as: FocusData.self) == nil ? .notAsked : .allowed
  }

  func start(_: PhoneSettings) { running = true }

  func stop() {
    running = false
  }

  func forget() {
    try? recorder.store.forget(.focus)
  }

  func changed(to name: String?) {
    guard running else { return }
    recorder.recordChange(.focus, .focus, FocusData(name: name?.limited(Self.longestName).filled))
  }
}
