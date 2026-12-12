// Le mini Claude du chalet dans la barre de menus de macOS, un par terminal où Claude tourne.
// Le mod écrit ~/.claude/barre-claude/<pid de Claude>.json ({ "etat": "busy" | "waiting" | "idle", "dossier": … }) ;
// cette app les relit, numérote les terminaux par ordre d'ouverture (1 = le plus ancien) et anime chacun.
import AppKit

let DOSSIER = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".claude/barre-claude")

// Les mêmes pixels que `CLAUDE` dans hooks/sprites.ts : debout, en marche, bras levé.
let DEBOUT = [".oooooo..", ".oKoooKo.", "ooooooooo", ".oooooooo", ".ooooooo.", ".o.o.o.o."]
let PAS = [".oooooo..", ".oKoooKo.", "ooooooooo", ".oooooooo", ".ooooooo.", "..oo.oo.."]
let SALUT = ["ooooooo..", "ooKoooKo.", ".oooooooo", ".oooooooo", ".ooooooo.", ".o.o.o.o."]
let ORANGE = NSColor(srgbRed: 0xd9 / 255, green: 0x77 / 255, blue: 0x57 / 255, alpha: 1)
let YEUX = NSColor(srgbRed: 0x1f / 255, green: 0x14 / 255, blue: 0x10 / 255, alpha: 1)

func dessin(_ rangees: [String], saut: CGFloat = 0, alpha: CGFloat = 1) -> NSImage {
  let p: CGFloat = 2 // 2 points par pixel : 18 × 12, la hauteur d'une icône de barre de menus
  return NSImage(size: NSSize(width: 9 * p, height: 16), flipped: true) { _ in
    for (y, rangee) in rangees.enumerated() {
      for (x, c) in rangee.enumerated() where c != "." {
        (c == "K" ? YEUX : ORANGE).withAlphaComponent(alpha).setFill()
        NSRect(x: CGFloat(x) * p, y: 2 - saut + CGFloat(y) * p, width: p, height: p).fill()
      }
    }
    return true
  }
}

let IMAGES = (
  marche: [dessin(DEBOUT), dessin(PAS, saut: 1)],
  attend: [dessin(SALUT), dessin(DEBOUT)],
  repos: [dessin(DEBOUT, alpha: 0.55)]
)

// Heure de lancement d'un processus, nil s'il n'existe plus.
func lancement(_ pid: Int32) -> Double? {
  var info = kinfo_proc()
  var taille = MemoryLayout<kinfo_proc>.stride
  var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_PID, pid]
  guard sysctl(&mib, 4, &info, &taille, nil, 0) == 0, taille > 0 else { return nil }
  let t = info.kp_proc.p_starttime
  return Double(t.tv_sec) + Double(t.tv_usec) / 1e6
}

struct Terminal: Equatable { let pid: Int32; let debut: Double; let etat: String; let dossier: String }

func terminaux() -> [Terminal] {
  let fichiers = (try? FileManager.default.contentsOfDirectory(at: DOSSIER, includingPropertiesForKeys: nil)) ?? []
  return fichiers.compactMap { url -> Terminal? in
    guard url.pathExtension == "json", let pid = Int32(url.deletingPathExtension().lastPathComponent) else { return nil }
    // shortcut: un pid réutilisé par un autre programme garde l'icône jusqu'à sa fin ; rare, sinon noter l'heure de lancement dans le fichier.
    guard let debut = lancement(pid) else {
      try? FileManager.default.removeItem(at: url) // Claude fermé (ou planté) : son fichier part avec lui
      return nil
    }
    let json = (try? Data(contentsOf: url)).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
    return Terminal(pid: pid, debut: debut, etat: json["etat"] as? String ?? "idle", dossier: json["dossier"] as? String ?? "")
  }.sorted { $0.debut < $1.debut }
}

final class Barre: NSObject, NSApplicationDelegate {
  var icones: [Int32: NSStatusItem] = [:]
  var liste: [Terminal] = []
  var image = 0
  var vide = 0

  func applicationDidFinishLaunching(_: Notification) {
    Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [unowned self] _ in relire() }
    Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [unowned self] _ in image += 1; animer() }
    relire()
  }

  func relire() {
    let nouvelle = terminaux()
    // Plus aucun Claude depuis 5 s : l'app s'en va, le prochain Claude la relance.
    vide = nouvelle.isEmpty ? vide + 1 : 0
    if vide >= 10 { NSApp.terminate(nil) }
    if nouvelle == liste { return } // rien de neuf : ne pas refaire un menu peut-être ouvert
    liste = nouvelle
    let vivants = Set(liste.map(\.pid))
    for (pid, icone) in icones where !vivants.contains(pid) {
      NSStatusBar.system.removeStatusItem(icone)
      icones[pid] = nil
    }
    for (i, t) in liste.enumerated() {
      let icone = icones[t.pid] ?? NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
      icones[t.pid] = icone
      icone.button?.imagePosition = .imageLeft
      icone.button?.font = .monospacedDigitSystemFont(ofSize: 11, weight: .semibold)
      icone.button?.title = "\(i + 1)"
      let nom = (t.dossier as NSString).lastPathComponent
      let mot = t.etat == "busy" ? "travaille" : t.etat == "waiting" ? "t'attend" : "prêt"
      icone.button?.toolTip = "Claude \(i + 1) — \(nom) : \(mot)"
      let menu = NSMenu()
      menu.addItem(withTitle: "Terminal \(i + 1) · \(nom)", action: nil, keyEquivalent: "")
      menu.addItem(withTitle: "Claude \(mot)", action: nil, keyEquivalent: "")
      menu.addItem(.separator())
      menu.addItem(withTitle: "Masquer jusqu'au prochain Claude", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
      icone.menu = menu
    }
    animer()
  }

  func animer() {
    for t in liste {
      let images = t.etat == "busy" ? IMAGES.marche : t.etat == "waiting" ? IMAGES.attend : IMAGES.repos
      // En attente, il salue moins vite : une demi-seconde par geste.
      let k = t.etat == "waiting" ? image / 2 : image
      icones[t.pid]?.button?.image = images[k % images.count]
    }
  }
}

let app = NSApplication.shared
let barre = Barre()
app.delegate = barre
app.setActivationPolicy(.accessory)
app.run()
