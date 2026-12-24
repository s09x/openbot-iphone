import CallKit

@MainActor
final class CallSource: NSObject, PhoneSource, @preconcurrency CXCallObserverDelegate {
  let source = DailySource.calls
  private let recorder: Recorder
  private var observer: CXCallObserver?

  init(recorder: Recorder) {
    self.recorder = recorder
  }

  func permission() async -> DailyPermission { .allowed }

  func start(_: PhoneSettings) {
    guard observer == nil else { return }
    let observer = CXCallObserver()
    observer.setDelegate(self, queue: .main)
    self.observer = observer
    report(observer)
  }

  func stop() {
    observer = nil
  }

  func forget() {
    try? recorder.store.forget(.call)
  }

  func callObserver(_ observer: CXCallObserver, callChanged _: CXCall) {
    report(observer)
  }

  private func report(_ observer: CXCallObserver) {
    let active = observer.calls.contains { !$0.hasEnded }
    guard active || recorder.store.fact(.call, as: CallData.self) != nil else { return }
    recorder.recordChange(.call, .call, CallData(active: active))
  }
}
