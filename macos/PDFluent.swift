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

private struct PDFSelection {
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
    private var timer: Timer?
    private var held = false
    private var pending: String?
    private var displayed: String?

    func handle(_ request: Request) {
        if request.type == "status" {
            send(["type": "status", "authorized": AXIsProcessTrusted()])
            return
        }
        guard request.type == "watch", let url = normalized(request.url) else { return }
        self.url = url
        timer?.invalidate()
        guard AXIsProcessTrusted() else {
            send(["type": "status", "authorized": false])
            return
        }
        held = false
        pending = nil
        displayed = nil
        if let app = NSWorkspace.shared.frontmostApplication, browserIDs.contains(app.bundleIdentifier ?? "") {
            displayed = pdfSelection(app, url: url)?.text
        }
        timer = Timer.scheduledTimer(withTimeInterval: 0.10, repeats: true) { [weak self] _ in self?.poll() }
    }

    private func poll() {
        if NSEvent.pressedMouseButtons & 1 != 0 {
            held = true
            pending = nil
            return
        }
        let released = held
        held = false
        guard let url, let app = NSWorkspace.shared.frontmostApplication,
              let bundle = app.bundleIdentifier, browserIDs.contains(bundle) else { return }
        guard let selection = pdfSelection(app, url: url) else {
            pending = nil
            displayed = nil
            return
        }
        if selection.text != displayed && (released || selection.text == pending) {
            displayed = selection.text
            send(selection.message)
        }
        pending = selection.text
    }
}

if CommandLine.arguments.dropFirst().first?.hasPrefix("chrome-extension://") != true {
    let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
    _ = AXIsProcessTrustedWithOptions([key: true] as CFDictionary)
    exit(0)
}

private let companion = Companion()
DispatchQueue.global().async {
    while let header = read(4) {
        let size = header.withUnsafeBytes { Int(UInt32(littleEndian: $0.loadUnaligned(as: UInt32.self))) }
        guard (1...65536).contains(size), let data = read(size) else { break }
        if let request = try? JSONDecoder().decode(Request.self, from: data) {
            DispatchQueue.main.async { companion.handle(request) }
        }
    }
    DispatchQueue.main.async { CFRunLoopStop(CFRunLoopGetMain()) }
}
CFRunLoopRun()
