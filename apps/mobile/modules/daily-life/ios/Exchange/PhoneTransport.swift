import Foundation

struct TransportAnswer: Sendable {
  let status: Int
  let body: Data
}

final class PhoneTransport: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
  private static let secondsToAnswer = 15.0

  private lazy var session: URLSession = {
    let configuration = URLSessionConfiguration.ephemeral
    configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
    configuration.httpShouldSetCookies = false
    return URLSession(configuration: configuration, delegate: self, delegateQueue: nil)
  }()

  func send(_ body: Data, to url: URL, waitSeconds: Int) async throws -> TransportAnswer {
    var request = URLRequest(url: url, timeoutInterval: Self.secondsToAnswer + Double(waitSeconds))
    request.httpMethod = "POST"
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.httpBody = body
    let (data, response) = try await session.data(for: request)
    guard let response = response as? HTTPURLResponse else { throw URLError(.badServerResponse) }
    return TransportAnswer(status: response.statusCode, body: data)
  }

  func urlSession(
    _: URLSession, task _: URLSessionTask, willPerformHTTPRedirection _: HTTPURLResponse, newRequest _: URLRequest,
    completionHandler: @escaping (URLRequest?) -> Void
  ) {
    completionHandler(nil)
  }
}

enum PhoneAddress {
  static func exchange(_ address: String?) -> URL? {
    guard let address, var parts = URLComponents(string: address), let host = parts.host, !host.isEmpty,
      parts.scheme == "https" || (parts.scheme == "http" && isThisDevice(host))
    else { return nil }
    parts.path = "/phone/v1/exchange"
    parts.query = nil
    parts.fragment = nil
    return parts.url
  }

  private static func isThisDevice(_ host: String) -> Bool {
    host == "127.0.0.1" || host == "localhost"
  }
}
