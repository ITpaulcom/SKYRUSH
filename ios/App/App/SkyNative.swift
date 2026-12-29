import UIKit
import GameKit
import Capacitor

// Eigene Brücke zwischen Spiel und iOS: Game Center (Erfolge) und Links aus App-Store-Events (skyrush://event/…).
// Gegenstück im Spiel: www/gamecenter.js
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SkyNativePlugin())
    }
}

@objc(SkyNativePlugin)
class SkyNativePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "SkyNativePlugin"
    let jsName = "SkyNative"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "gcStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gcShow", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gcReport", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeLink", returnType: CAPPluginReturnPromise)
    ]

    // Link, mit dem die App geöffnet wurde. Bleibt liegen, bis das Spiel ihn abholt (Kaltstart).
    private static var pendingLink: String?
    private static let linkNote = Notification.Name("SkyNativeLink")

    static func handle(_ url: URL?) {
        guard let url = url, url.scheme?.lowercased() == "skyrush", url.host?.lowercased() == "event" else { return }
        DispatchQueue.main.async {
            pendingLink = url.absoluteString
            NotificationCenter.default.post(name: linkNote, object: nil)
        }
    }

    // Anmeldefenster von Apple: nicht ungefragt beim Start zeigen, sondern erst, wenn der Spieler auf „Game Center“ tippt.
    private var loginView: UIViewController?

    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(linkArrived), name: Self.linkNote, object: nil)
        DispatchQueue.main.async {
            GKLocalPlayer.local.authenticateHandler = { [weak self] viewController, _ in
                guard let self = self else { return }
                self.loginView = viewController
                self.notifyListeners("gcAuth", data: self.status())
            }
        }
    }

    deinit { NotificationCenter.default.removeObserver(self) }

    @objc private func linkArrived() { notifyListeners("link", data: [:]) }

    private func status() -> [String: Any] {
        return ["auth": GKLocalPlayer.local.isAuthenticated, "login": loginView != nil]
    }

    @objc func gcStatus(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(self.status()) }
    }

    @objc func gcShow(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if GKLocalPlayer.local.isAuthenticated {
                GKAccessPoint.shared.trigger(state: .achievements) { }
                call.resolve(["shown": true])
            } else if let login = self.loginView, let host = self.bridge?.viewController, host.presentedViewController == nil {
                host.present(login, animated: true)
                call.resolve(["shown": true])
            } else {
                call.resolve(["shown": false])   // in den iOS-Einstellungen ausgeschaltet oder abgelehnt
            }
        }
    }

    // list: [{ id, pct }] – Game Center behält immer den höchsten Stand
    @objc func gcReport(_ call: CAPPluginCall) {
        let list = call.getArray("list", JSObject.self) ?? []
        let banner = call.getBool("banner") ?? false
        DispatchQueue.main.async {
            guard GKLocalPlayer.local.isAuthenticated else { call.reject("not authenticated"); return }
            let items: [GKAchievement] = list.compactMap { entry in
                guard let id = entry["id"] as? String, let pct = (entry["pct"] as? NSNumber)?.doubleValue else { return nil }
                let achievement = GKAchievement(identifier: id)
                achievement.percentComplete = min(100, max(0, pct))
                achievement.showsCompletionBanner = banner
                return achievement
            }
            guard !items.isEmpty else { call.resolve(); return }
            GKAchievement.report(items) { error in
                if let error = error { call.reject(error.localizedDescription) } else { call.resolve() }
            }
        }
    }

    @objc func takeLink(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let link = Self.pendingLink
            Self.pendingLink = nil
            call.resolve(["url": link ?? ""])
        }
    }
}
