import Foundation

@MainActor
final class WallTimer {
  private var timer: DispatchSourceTimer?
  private(set) var firesAt: Date?

  func set(for date: Date, _ work: @escaping @MainActor () -> Void) {
    cancel()
    let timer = DispatchSource.makeTimerSource(queue: .main)
    timer.schedule(wallDeadline: .now() + max(0, date.timeIntervalSinceNow))
    timer.setEventHandler { [weak self] in
      MainActor.assumeIsolated {
        self?.cancel()
        work()
      }
    }
    timer.resume()
    self.timer = timer
    firesAt = date
  }

  func cancel() {
    timer?.cancel()
    timer = nil
    firesAt = nil
  }
}
