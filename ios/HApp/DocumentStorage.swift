import Foundation
import React

private enum ErrorKeys {
  static let saveFailed = "error.saveFailed"
  static let createDirFailed = "error.createDirFailed"
  static let writeFailed = "error.writeFailed"
  static let readFailed = "error.readFailed"
  static let invalidFileName = "error.invalidFileName"
  static let invalidStoragePath = "error.invalidStoragePath"
  static let storageMigrationFailed = "error.storageMigrationFailed"
}

private struct DocumentStorageError: LocalizedError {
  let key: String

  var errorDescription: String? {
    key
  }
}

@objc(DocumentStorage)
class DocumentStorage: NSObject {
  private static let appFolder = "HAppNotes"
  private static let defaultStorageBase = "Documents"
  private static let prefsStorageBaseKey = "storage_base_path"
  private static let invalidChars = CharacterSet(charactersIn: "\\/:*?\"<>|")

  private let ioQueue = DispatchQueue(
    label: "com.happ.documentstorage.io",
    qos: .utility
  )

  @objc
  static func requiresMainQueueSetup() -> Bool {
    false
  }

  @objc
  func exitApplication() {
    DispatchQueue.main.async {
      exit(0)
    }
  }

  @objc
  func getAppInfo(
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    let version =
      Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? ""
    resolve([
      "version": version,
      "buildDate": DocumentStorage.bundleBuildDate(),
    ])
  }

  @objc
  func getStorageBasePath(
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(DocumentStorage.readStorageBasePath())
  }

  @objc
  func setStorageBasePath(
    _ basePath: String,
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    ioQueue.async {
      do {
        let normalized = try DocumentStorage.normalizeBasePath(basePath)
        let current = DocumentStorage.readStorageBasePath()
        if normalized != current {
          try DocumentStorage.migrateStorage(from: current, to: normalized)
          DocumentStorage.writeStorageBasePath(normalized)
        }
        resolve(DocumentStorage.displayPath(for: normalized))
      } catch let error as DocumentStorageError {
        reject(error.key, error.key, error)
      } catch {
        reject(ErrorKeys.storageMigrationFailed, ErrorKeys.storageMigrationFailed, error)
      }
    }
  }

  @objc
  func listDocuments(
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    ioQueue.async {
      do {
        let files = try DocumentStorage.listFileEntries()
        resolve(files)
      } catch let error as DocumentStorageError {
        reject(error.key, error.key, error)
      } catch {
        reject(ErrorKeys.readFailed, ErrorKeys.readFailed, error)
      }
    }
  }

  @objc
  func loadDocument(
    _ fileName: String,
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    ioQueue.async {
      do {
        let safeName = try DocumentStorage.sanitizeFileName(fileName)
        let content = try DocumentStorage.readContent(from: safeName)
        resolve(content)
      } catch let error as DocumentStorageError {
        reject(error.key, error.key, error)
      } catch {
        reject(ErrorKeys.readFailed, ErrorKeys.readFailed, error)
      }
    }
  }

  @objc
  func deleteDocument(
    _ fileName: String,
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    ioQueue.async {
      do {
        let safeName = try DocumentStorage.sanitizeFileName(fileName)
        try DocumentStorage.deleteFile(safeName)
        resolve(nil)
      } catch let error as DocumentStorageError {
        reject(error.key, error.key, error)
      } catch {
        reject(ErrorKeys.writeFailed, ErrorKeys.writeFailed, error)
      }
    }
  }

  @objc
  func saveDocument(
    _ content: String,
    fileName: String,
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    ioQueue.async {
      do {
        let safeName = try DocumentStorage.sanitizeFileName(fileName)
        let path = try DocumentStorage.writeContent(content, to: safeName)
        resolve(path)
      } catch let error as DocumentStorageError {
        reject(error.key, error.key, error)
      } catch {
        reject(ErrorKeys.saveFailed, ErrorKeys.saveFailed, error)
      }
    }
  }

  private static func readStorageBasePath() -> String {
    let stored = UserDefaults.standard.string(forKey: prefsStorageBaseKey)
    return stored ?? defaultStorageBase
  }

  private static func writeStorageBasePath(_ basePath: String) {
    UserDefaults.standard.set(basePath, forKey: prefsStorageBaseKey)
  }

  private static func displayPath(for basePath: String) -> String {
    "\(basePath)/\(appFolder)"
  }

  private static func normalizeBasePath(_ basePath: String) throws -> String {
    let trimmed = basePath.trimmingCharacters(in: .whitespacesAndNewlines)
      .replacingOccurrences(of: "\\", with: "/")
    let segments = trimmed
      .split(separator: "/")
      .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
      .filter { !$0.isEmpty }

    if segments.isEmpty {
      throw DocumentStorageError(key: ErrorKeys.invalidStoragePath)
    }

    for segment in segments {
      if segment == ".." || segment == "." {
        throw DocumentStorageError(key: ErrorKeys.invalidStoragePath)
      }
      if segment.unicodeScalars.contains(where: { invalidChars.contains($0) }) {
        throw DocumentStorageError(key: ErrorKeys.invalidStoragePath)
      }
      if segment.caseInsensitiveCompare(appFolder) == .orderedSame {
        throw DocumentStorageError(key: ErrorKeys.invalidStoragePath)
      }
    }

    return segments.joined(separator: "/")
  }

  private static func notesDirectory(for basePath: String? = nil) throws -> URL {
    guard
      let documents = FileManager.default.urls(
        for: .documentDirectory,
        in: .userDomainMask
      ).first
    else {
      throw DocumentStorageError(key: ErrorKeys.createDirFailed)
    }

    let normalized = try normalizeBasePath(basePath ?? readStorageBasePath())
    if normalized == defaultStorageBase {
      return documents.appendingPathComponent(appFolder, isDirectory: true)
    }

    var directory = documents
    for segment in normalized.split(separator: "/") {
      directory = directory.appendingPathComponent(String(segment), isDirectory: true)
    }
    return directory.appendingPathComponent(appFolder, isDirectory: true)
  }

  private static func migrateStorage(from oldBase: String, to newBase: String) throws {
    let oldDirectory = try notesDirectory(for: oldBase)
    let newDirectory = try notesDirectory(for: newBase)

    if oldDirectory.path == newDirectory.path {
      return
    }

    guard FileManager.default.fileExists(atPath: oldDirectory.path) else {
      return
    }

    try FileManager.default.createDirectory(
      at: newDirectory,
      withIntermediateDirectories: true
    )

    let urls = try FileManager.default.contentsOfDirectory(
      at: oldDirectory,
      includingPropertiesForKeys: nil,
      options: [.skipsHiddenFiles]
    )

    for url in urls where !url.hasDirectoryPath {
      let destination = newDirectory.appendingPathComponent(url.lastPathComponent)
      if FileManager.default.fileExists(atPath: destination.path) {
        try FileManager.default.removeItem(at: destination)
      }
      try FileManager.default.copyItem(at: url, to: destination)
      try FileManager.default.removeItem(at: url)
    }

    try removeOldNotesDirectory(oldDirectory)
  }

  private static func removeOldNotesDirectory(_ directory: URL) throws {
    guard FileManager.default.fileExists(atPath: directory.path) else {
      return
    }

    let remaining = try FileManager.default.contentsOfDirectory(
      at: directory,
      includingPropertiesForKeys: nil,
      options: [.skipsHiddenFiles]
    )
    if !remaining.isEmpty {
      throw DocumentStorageError(key: ErrorKeys.storageMigrationFailed)
    }

    try FileManager.default.removeItem(at: directory)
  }

  private static func fileURL(for fileName: String) throws -> URL {
    try notesDirectory().appendingPathComponent(fileName)
  }

  private static func sanitizeFileName(_ fileName: String) throws -> String {
    let trimmed = fileName.trimmingCharacters(in: .whitespacesAndNewlines)
    if trimmed.isEmpty || trimmed.contains("..") {
      throw DocumentStorageError(key: ErrorKeys.invalidFileName)
    }

    if trimmed.unicodeScalars.contains(where: { invalidChars.contains($0) }) {
      throw DocumentStorageError(key: ErrorKeys.invalidFileName)
    }

    return trimmed
  }

  private static func bundleBuildDate() -> String {
    guard
      let url = Bundle.main.executableURL,
      let attributes = try? FileManager.default.attributesOfItem(atPath: url.path),
      let modificationDate = attributes[.modificationDate] as? Date
    else {
      return ""
    }

    let formatter = DateFormatter()
    formatter.calendar = Calendar(identifier: .gregorian)
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.timeZone = TimeZone(secondsFromGMT: 0)
    formatter.dateFormat = "yyyy-MM-dd"
    return formatter.string(from: modificationDate)
  }

  private static func listFileEntries() throws -> [[String: Any]] {
    let directory = try notesDirectory()
    guard FileManager.default.fileExists(atPath: directory.path) else {
      return []
    }

    let urls = try FileManager.default.contentsOfDirectory(
      at: directory,
      includingPropertiesForKeys: [.contentModificationDateKey],
      options: [.skipsHiddenFiles]
    )

    return urls
      .filter { !$0.hasDirectoryPath }
      .map { url in
        let modifiedAtMs: Double
        if
          let date = try? url.resourceValues(forKeys: [.contentModificationDateKey])
            .contentModificationDate
        {
          modifiedAtMs = date.timeIntervalSince1970 * 1000
        } else {
          modifiedAtMs = 0
        }

        return [
          "fileName": url.lastPathComponent,
          "modifiedAtMs": modifiedAtMs,
        ]
      }
      .sorted { ($0["fileName"] as? String ?? "") < ($1["fileName"] as? String ?? "") }
  }

  private static func readContent(from fileName: String) throws -> String {
    let url = try fileURL(for: fileName)
    if !FileManager.default.fileExists(atPath: url.path) {
      return ""
    }

    do {
      return try String(contentsOf: url, encoding: .utf8)
    } catch {
      throw DocumentStorageError(key: ErrorKeys.readFailed)
    }
  }

  private static func deleteFile(_ fileName: String) throws {
    let url = try fileURL(for: fileName)
    if FileManager.default.fileExists(atPath: url.path) {
      try FileManager.default.removeItem(at: url)
    }
  }

  private static func writeContent(_ content: String, to fileName: String) throws -> String {
    let directory = try notesDirectory()
    do {
      try FileManager.default.createDirectory(
        at: directory,
        withIntermediateDirectories: true
      )
    } catch {
      throw DocumentStorageError(key: ErrorKeys.createDirFailed)
    }

    let url = directory.appendingPathComponent(fileName)
    do {
      try content.write(to: url, atomically: true, encoding: .utf8)
    } catch {
      throw DocumentStorageError(key: ErrorKeys.writeFailed)
    }

    return "\(displayPath(for: readStorageBasePath()))/\(fileName)"
  }
}
