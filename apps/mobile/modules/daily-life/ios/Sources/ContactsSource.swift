import Contacts
import Foundation

enum ContactCopy {
  private static let longestId = 200
  private static let longestName = 500
  private static let longestLabel = 100
  private static let longestPhone = 100
  private static let longestEmail = 320
  private static let longestAddress = 1_000

  static func all(from store: CNContactStore) throws -> [ContactData] {
    let request = CNContactFetchRequest(keysToFetch: [
      CNContactFormatter.descriptorForRequiredKeys(for: .fullName), CNContactNicknameKey as CNKeyDescriptor,
      CNContactOrganizationNameKey as CNKeyDescriptor, CNContactPhoneNumbersKey as CNKeyDescriptor,
      CNContactEmailAddressesKey as CNKeyDescriptor, CNContactPostalAddressesKey as CNKeyDescriptor,
      CNContactRelationsKey as CNKeyDescriptor, CNContactBirthdayKey as CNKeyDescriptor,
    ])
    var contacts: [ContactData] = []
    try store.enumerateContacts(with: request) { contact, _ in contacts.append(data(contact)) }
    return contacts.sorted { $0.id < $1.id }
  }

  private static func data(_ contact: CNContact) -> ContactData {
    let name = CNContactFormatter.string(from: contact, style: .fullName) ?? contact.organizationName
    return ContactData(
      id: contact.identifier.limited(longestId),
      name: name.limited(longestName),
      nickname: contact.nickname.limited(longestName).filled,
      organization: contact.organizationName.limited(longestName).filled,
      phones: contact.phoneNumbers.map { labeled($0.label, $0.value.stringValue, longestPhone) },
      emails: contact.emailAddresses.map { labeled($0.label, $0.value as String, longestEmail) },
      addresses: contact.postalAddresses.map {
        labeled($0.label, CNPostalAddressFormatter.string(from: $0.value, style: .mailingAddress), longestAddress)
      },
      relations: contact.contactRelations.map {
        ContactData.Relation(label: label($0.label), name: $0.value.name.limited(longestName))
      },
      birthday: contact.birthday.flatMap(day))
  }

  private static func labeled(_ name: String?, _ value: String, _ length: Int) -> ContactData.Labeled {
    ContactData.Labeled(label: label(name), value: value.limited(length))
  }

  private static func label(_ name: String?) -> String {
    CNLabeledValue<NSString>.localizedString(forLabel: name ?? "").limited(longestLabel)
  }

  private static func day(_ parts: DateComponents) -> String? {
    guard let month = parts.month, let day = parts.day else { return nil }
    let year = parts.year.map { String(format: "%04d", $0) } ?? "-"
    return "\(year)-" + String(format: "%02d-%02d", month, day)
  }
}

@MainActor
enum ContactsPermission {
  static var state: DailyPermission {
    let status = CNContactStore.authorizationStatus(for: .contacts)
    if #available(iOS 18.0, *), status == .limited { return .limited }
    switch status {
    case .notDetermined: return .notAsked
    case .authorized: return .allowed
    default: return .denied
    }
  }

  static func request(with contacts: CNContactStore = CNContactStore()) async {
    _ = try? await contacts.requestAccess(for: .contacts)
  }
}

@MainActor
final class ContactsSource: PhoneSource {
  let source = DailySource.contacts
  private let recorder: Recorder
  private let ledger: CopyLedger
  private let contacts = CNContactStore()
  private var observer: NSObjectProtocol?
  private let changes = Debounce(seconds: 5)

  init(recorder: Recorder) {
    self.recorder = recorder
    ledger = CopyLedger(store: recorder.store, queue: recorder.queue)
  }

  func permission() async -> DailyPermission { ContactsPermission.state }

  func requestPermission(_: HealthAccess) async -> DailyPermission {
    await ContactsPermission.request(with: contacts)
    return ContactsPermission.state
  }

  func start(_: PhoneSettings) {
    guard ContactsPermission.state.usable, observer == nil else { return }
    observer = NotificationCenter.default.addObserver(forName: .CNContactStoreDidChange, object: nil, queue: .main) {
      [weak self] _ in MainActor.assumeIsolated { self?.changed() }
    }
    changed()
  }

  func stop() {
    if let observer { NotificationCenter.default.removeObserver(observer) }
    observer = nil
    changes.cancel()
  }

  func forget() {
    try? ledger.forget(.contacts)
  }

  func wanted() {
    guard observer != nil, (try? ledger.isUnsent(.contacts)) == false else { return }
    Task { await copy(complete: true) }
  }

  private func changed() {
    changes.run { [weak self] in await self?.copy(complete: false) }
  }

  private func copy(complete: Bool) async {
    let (recorder, ledger, contacts) = (recorder, ledger, contacts)
    await Task.detached(priority: .utility) {
      do {
        let found = try ContactCopy.all(from: contacts)
        let revision = Digest.text([try Wire.text(found)])
        guard complete || revision != ledger.revision(.contacts) else { return }
        let parts = try CopyLedger.parts(found)
        try ledger.keep(.contacts, revision: revision, items: []) {
          for (index, part) in parts.enumerated() {
            try recorder.keep(
              .contactsSnapshot,
              ContactsSnapshotData(revision: revision, part: index, parts: parts.count, contacts: part))
          }
        }
      } catch {
        DailyLifeLog.failed("copy the contacts", error)
      }
    }.value
  }
}
