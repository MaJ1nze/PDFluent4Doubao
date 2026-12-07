import AppKit
import ApplicationServices

private let browserIDs = ["com.google.Chrome", "com.google.chrome.for.testing"]
private let input = FileHandle.standardInput
private let output = FileHandle.standardOutput

private struct Request: Decodable {
    let type: String
    let url: URL?
}

private func read(_ count: Int) -> Data? {
    var data = Data()
    while data.count < count {
        let part = input.readData(ofLength: count - data.count)
        guard !part.isEmpty else { return nil }
        data.append(part)
    }
    return data
}

private func send(_ message: [String: Any]) {
    guard let data = try? JSONSerialization.data(withJSONObject: message), data.count <= 1_000_000 else { return }
    var length = UInt32(data.count).littleEndian
    var frame = Data(bytes: &length, count: 4)
    frame.append(data)
    output.write(frame)
}

private func attribute(_ node: AXUIElement, _ name: String) -> CFTypeRef? {
    var value: CFTypeRef?
    return AXUIElementCopyAttributeValue(node, name as CFString, &value) == .success ? value : nil
}

private func element(_ node: AXUIElement, _ name: String) -> AXUIElement? {
    guard let value = attribute(node, name), CFGetTypeID(value) == AXUIElementGetTypeID() else { return nil }
    return unsafeBitCast(value, to: AXUIElement.self)
}

private func parameter(_ node: AXUIElement, _ name: String, _ input: CFTypeRef) -> CFTypeRef? {
    var value: CFTypeRef?
    return AXUIElementCopyParameterizedAttributeValue(node, name as CFString, input, &value) == .success ? value : nil
}

private func rectangle(_ value: CFTypeRef?) -> CGRect? {
    guard let value, CFGetTypeID(value) == AXValueGetTypeID() else { return nil }
    var rect = CGRect.zero
    let ax = unsafeBitCast(value, to: AXValue.self)
    return AXValueGetValue(ax, .cgRect, &rect) && !rect.isEmpty ? rect : nil
}

private func bounds(_ node: AXUIElement) -> CGRect? {
    guard let position = attribute(node, "AXPosition"), let size = attribute(node, "AXSize"),
          CFGetTypeID(position) == AXValueGetTypeID(), CFGetTypeID(size) == AXValueGetTypeID() else { return nil }
    var origin = CGPoint.zero
    var dimensions = CGSize.zero
    guard AXValueGetValue(unsafeBitCast(position, to: AXValue.self), .cgPoint, &origin),
          AXValueGetValue(unsafeBitCast(size, to: AXValue.self), .cgSize, &dimensions) else { return nil }
    let rect = CGRect(origin: origin, size: dimensions)
    return rect.isEmpty ? nil : rect
}

private func normalized(_ url: URL?) -> String? {
    guard let url, var parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return nil }
    if url.isFileURL { return url.standardizedFileURL.path }
    guard ["https", "http"].contains(parts.scheme), parts.host != nil else { return nil }
    parts.fragment = nil
    return parts.string
}

private func address(_ node: AXUIElement) -> String? {
    let value = attribute(node, "AXURL")
    return normalized((value as? URL) ?? (value as? String).flatMap(URL.init(string:)))
}

private func lineage(from node: AXUIElement) -> [AXUIElement] {
    var chain = [node]
    while chain.count < 18, let last = chain.last, let parent = element(last, "AXParent") {
        if CFEqual(parent, last) { break }
        chain.append(parent)
    }
    return chain
}

private func descendants(_ root: AXUIElement, limit: Int) -> [AXUIElement] {
    var list: [AXUIElement] = [root]
    var index = 0
    while index < list.count && list.count < limit {
        let current = list[index]
        index += 1
        if let children = attribute(current, "AXChildren") as? [AXUIElement] {
            list.append(contentsOf: children.prefix(limit - list.count))
        }
    }
    return list
}

private func array(_ rect: CGRect) -> [CGFloat] {
    [rect.minX, rect.minY, rect.width, rect.height]
}

private struct PDFSelection: Equatable {
    let text: String
    let bounds: CGRect
    let viewport: CGRect

    var message: [String: Any] {
        var data: [String: Any] = ["type": "selection", "text": text, "bounds": array(bounds), "viewport": array(viewport)]
        if let pointer = CGEvent(source: nil)?.location, bounds.insetBy(dx: -20, dy: -12).contains(pointer) {
            data["pointer"] = [pointer.x, pointer.y]
        }
        return data
    }
}

private func selection(in candidates: [AXUIElement], viewport: CGRect) -> PDFSelection? {
    for node in candidates {
        let marker = attribute(node, "AXSelectedTextMarkerRange")
        let directText = attribute(node, "AXSelectedText") as? String
        let text = directText?.isEmpty == false ? directText
            : marker.flatMap { parameter(node, "AXStringForTextMarkerRange", $0) as? String }
        guard let text, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { continue }
        let selection = marker.flatMap { rectangle(parameter(node, "AXBoundsForTextMarkerRange", $0)) }
            ?? attribute(node, "AXSelectedTextRange").flatMap { rectangle(parameter(node, "AXBoundsForRange", $0)) }
        guard let selection, selection.intersects(viewport) else { continue }
        return PDFSelection(text: text, bounds: selection, viewport: viewport)
    }
    return nil
}

private func pdfSelection(_ app: NSRunningApplication, url: String) -> PDFSelection? {
    let browser = AXUIElementCreateApplication(app.processIdentifier)
    AXUIElementSetMessagingTimeout(browser, 0.2)
    guard let focus = element(browser, "AXFocusedUIElement") else { return nil }

    let chain = lineage(from: focus)
    let webAreas = chain.indices.filter { attribute(chain[$0], "AXRole") as? String == "AXWebArea" }
    if let pdf = webAreas.first, let outer = webAreas.last(where: { address(chain[$0]) == url }),
       pdf < outer, let viewport = bounds(chain[outer]),
       let result = selection(in: Array(chain.prefix(through: pdf)), viewport: viewport) {
        return result
    }

    guard let outer = webAreas.last(where: { address(chain[$0]) == url }).map({ chain[$0] }),
          let viewport = bounds(outer),
          let viewer = descendants(outer, limit: 24).first(where: {
              (attribute($0, "AXURL") as? URL)?.host == "mhjfbmdgcfjbbpaeojofohoefgiehjai"
          }) else { return nil }
    return selection(in: descendants(viewer, limit: 64), viewport: viewport)
}

private final class Companion {
    private var url: String?
    private var monitor: Any?
    private var observer: AXObserver?
    private var fallback: Timer?
    private var mousePressed = false
    private var revision = 0
    private var displayed: PDFSelection?

    func handle(_ request: Request) {
        if request.type == "status" {
            send(["type": "status", "authorized": AXIsProcessTrusted()])
            return
        }
        guard request.type == "watch", let url = normalized(request.url) else { return }
        guard AXIsProcessTrusted() else {
            send(["type": "status", "authorized": false])
            return
        }
        self.url = url
        revision += 1
        displayed = nil
        guard monitor == nil, fallback == nil else { return }
        monitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .leftMouseUp]) { [weak self] event in
            self?.handleInput(event)
        }
        if monitor == nil {
            fallback = Timer.scheduledTimer(withTimeInterval: 0.025, repeats: true) { [weak self] _ in
                self?.checkMouse()
            }
        }
        for app in [NSRunningApplication(processIdentifier: getppid()), NSWorkspace.shared.frontmostApplication].compactMap({ $0 }) {
            if let bundle = app.bundleIdentifier, browserIDs.contains(bundle) {
                observeSelection(in: app)
                break
            }
        }
    }

    private func observeSelection(in app: NSRunningApplication) {
        var observation: AXObserver?
        guard AXObserverCreate(app.processIdentifier, { _, _, _, context in
            guard let context else { return }
            Unmanaged<Companion>.fromOpaque(context).takeUnretainedValue().readSelection()
        }, &observation) == .success, let observation else { return }
        let browser = AXUIElementCreateApplication(app.processIdentifier)
        let context = Unmanaged.passUnretained(self).toOpaque()
        guard AXObserverAddNotification(observation, browser, kAXSelectedTextChangedNotification as CFString, context) == .success else { return }
        observer = observation
        CFRunLoopAddSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(observation), .commonModes)
    }

    private func handleInput(_ event: NSEvent) {
        switch event.type {
        case .leftMouseDown:
            revision += 1
        case .leftMouseUp:
            readSelection()
        default:
            break
        }
    }

    private func checkMouse() {
        let pressed = NSEvent.pressedMouseButtons & 1 != 0
        let released = mousePressed && !pressed
        if pressed && !mousePressed { revision += 1 }
        mousePressed = pressed
        if released { readSelection() }
    }

    private func readSelection() {
        revision += 1
        let check = revision
        DispatchQueue.main.async { [weak self] in self?.sample(check, attempt: 0) }
    }

    private func sample(_ check: Int, attempt: Int) {
        guard revision == check, NSEvent.pressedMouseButtons & 1 == 0, let url,
              let app = NSWorkspace.shared.frontmostApplication,
              let bundle = app.bundleIdentifier, browserIDs.contains(bundle) else { return }
        let selection = pdfSelection(app, url: url)
        if let selection, selection != displayed {
            displayed = selection
            send(selection.message)
            return
        }
        if attempt == 2 {
            if selection == nil { displayed = nil }
            return
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + (attempt == 0 ? 0.025 : 0.055)) { [weak self] in
            self?.sample(check, attempt: attempt + 1)
        }
    }
}

if CommandLine.arguments.dropFirst().first?.hasPrefix("chrome-extension://") != true {
    let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
    _ = AXIsProcessTrustedWithOptions([key: true] as CFDictionary)
    exit(0)
}

private let companion = Companion()
NSApplication.shared.setActivationPolicy(.prohibited)
DispatchQueue.global().async {
    while let header = read(4) {
        let size = header.withUnsafeBytes { Int(UInt32(littleEndian: $0.loadUnaligned(as: UInt32.self))) }
        guard (1...65536).contains(size), let data = read(size) else { break }
        if let request = try? JSONDecoder().decode(Request.self, from: data) {
            DispatchQueue.main.async { companion.handle(request) }
        }
    }
    DispatchQueue.main.async { exit(0) }
}
NSApplication.shared.run()
