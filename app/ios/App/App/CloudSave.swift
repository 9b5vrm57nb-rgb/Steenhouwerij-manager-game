import Foundation
import UIKit
import Capacitor

/// Bewaart het spel in een bestand op het toestel en, als de speler iCloud gebruikt, ook in iCloud.
/// Het bestand zit mee in de gewone reservekopie van de iPhone.
@objc(CloudSavePlugin)
public class CloudSavePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CloudSavePlugin"
    public let jsName = "CloudSave"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise)
    ]
    private let key = "spel"
    private let queue = DispatchQueue(label: "spel.bewaren")
    private var store: NSUbiquitousKeyValueStore { NSUbiquitousKeyValueStore.default }

    private var fileURL: URL? {
        guard let dir = try? FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true) else { return nil }
        return dir.appendingPathComponent("spel.json")
    }

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(cloudChanged(_:)),
                                               name: NSUbiquitousKeyValueStore.didChangeExternallyNotification, object: store)
        store.synchronize()
    }

    @objc private func cloudChanged(_ note: Notification) {
        guard let text = store.string(forKey: key) else { return }
        notifyListeners("cloudChanged", data: ["cloud": text], retainUntilConsumed: true)
    }

    @objc func load(_ call: CAPPluginCall) {
        queue.async {
            var result: [String: Any] = [:]
            if let url = self.fileURL, let text = try? String(contentsOf: url, encoding: .utf8) { result["local"] = text }
            self.store.synchronize()
            if let text = self.store.string(forKey: self.key) { result["cloud"] = text }
            call.resolve(result)
        }
    }

    @objc func save(_ call: CAPPluginCall) {
        guard let text = call.getString("text"), !text.isEmpty else {
            call.reject("Geen tekst")
            return
        }
        let cloud = call.getBool("cloud") ?? false
        DispatchQueue.main.async {
            // Vraag wat extra tijd: bewaren gebeurt vaak net als de app naar de achtergrond gaat.
            var task = UIBackgroundTaskIdentifier.invalid
            let finish = {
                if task != .invalid { UIApplication.shared.endBackgroundTask(task) }
                task = .invalid
            }
            task = UIApplication.shared.beginBackgroundTask(withName: "bewaren", expirationHandler: finish)
            self.queue.async {
                do {
                    guard let url = self.fileURL else { throw CocoaError(.fileNoSuchFile) }
                    try text.write(to: url, atomically: true, encoding: .utf8)
                    if cloud {
                        self.store.set(text, forKey: self.key)
                        self.store.synchronize()
                    }
                    call.resolve()
                } catch {
                    call.reject("Bewaren mislukt", nil, error)
                }
                DispatchQueue.main.async(execute: finish)
            }
        }
    }
}

/// Het scherm waarin het spel draait, met ons eigen bewaar-onderdeel erbij.
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(CloudSavePlugin())
    }
}
