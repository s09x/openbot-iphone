import Foundation

@MainActor
final class Debounce {
  private let seconds: Double
  private var waiting: Task<Void, Never>?

  init(seconds: Double) {
    self.seconds = seconds
  }

  func run(_ work: @escaping @MainActor () async -> Void) {
    waiting?.cancel()
    waiting = Task { [seconds] in
      let time = BackgroundTime("debounce")
      defer { time.end() }
      try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
      guard !Task.isCancelled else { return }
      await work()
    }
  }

  func cancel() {
    waiting?.cancel()
    waiting = nil
  }
}
