import Foundation
import UIKit
@preconcurrency import ARKit
@preconcurrency import SceneKit

// MARK: - Modelo de datos del spec JSON (src/steam/arScenes.ts)

struct ValeriaScenePiece {
  let mesh: String
  let r: CGFloat
  let g: CGFloat
  let b: CGFloat
  let x: Float
  let y: Float
  let z: Float
  let placed: Bool
}

struct ValeriaSceneLua {
  let x: Float
  let y: Float
  let z: Float
  let rotDeg: Float
}

struct ValeriaSceneStep {
  let label: String
  let hint: String
  let pieces: [ValeriaScenePiece]
  let arrows: [(SIMD3<Float>, SIMD3<Float>)]
  let lua: [ValeriaSceneLua]
}

struct ValeriaSceneModel {
  let steps: [ValeriaSceneStep]
  let luaParts: [ValeriaScenePiece]
}

struct ValeriaSceneEvent {
  let id: String
  let label: String
  let prompt: String
  let face: String
}

struct ValeriaSceneShape {
  let kind: String
  let style: String
  let pts: [(Float, Float)]
  let w: Float
  let d: Float
  let r: Float
  let y: Float
  let text: String
  let after: String?
  let last: Set<String>

  func isVisible(confirmed: Set<String>, lastEvent: String?) -> Bool {
    if !last.isEmpty {
      return lastEvent != nil && last.contains(lastEvent!)
    }
    if let after = after {
      return confirmed.contains(after)
    }
    return true
  }
}

struct ValeriaSceneSpec {
  let title: String
  let placeHint: String
  let searchHint: String
  let closeLabel: String
  let replaceLabel: String
  let luaPrefix: String
  let events: [ValeriaSceneEvent]
  let shapes: [ValeriaSceneShape]
  let model: ValeriaSceneModel?
  let playLabel: String
  let hideLabel: String
  let showLabel: String

  static func parse(jsonString: String) -> ValeriaSceneSpec {
    guard let data = jsonString.data(using: .utf8),
          let root = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else {
      return ValeriaSceneSpec(
        title: "", placeHint: "", searchHint: "", closeLabel: "OK",
        replaceLabel: "", luaPrefix: "", events: [], shapes: [], model: nil,
        playLabel: "▶", hideLabel: "", showLabel: ""
      )
    }

    func flt(_ arr: [Any]?, _ idx: Int) -> Float {
      guard let arr = arr, idx < arr.count else { return 0 }
      if let n = arr[idx] as? NSNumber { return n.floatValue }
      return 0
    }

    func parsePiece(_ dict: [String: Any]) -> ValeriaScenePiece {
      let c = dict["rgb"] as? [Any]
      let p = dict["p"] as? [Any]
      return ValeriaScenePiece(
        mesh: dict["m"] as? String ?? "",
        r: CGFloat(flt(c, 0)),
        g: CGFloat(flt(c, 1)),
        b: CGFloat(flt(c, 2)),
        x: flt(p, 0),
        y: flt(p, 1),
        z: flt(p, 2),
        placed: dict["placed"] as? Bool ?? false
      )
    }

    let rawEvents = root["events"] as? [[String: Any]] ?? []
    let events = rawEvents.map { e in
      ValeriaSceneEvent(
        id: e["id"] as? String ?? "",
        label: e["label"] as? String ?? "",
        prompt: e["prompt"] as? String ?? "",
        face: e["face"] as? String ?? ""
      )
    }

    let rawShapes = root["shapes"] as? [[String: Any]] ?? []
    let shapes: [ValeriaSceneShape] = rawShapes.map { s in
      let rawPts = s["pts"] as? [[Any]] ?? []
      let pts = rawPts.map { pair -> (Float, Float) in
        (flt(pair, 0), flt(pair, 1))
      }
      let lastArr = s["last"] as? [String] ?? []
      return ValeriaSceneShape(
        kind: s["kind"] as? String ?? "",
        style: s["style"] as? String ?? "piece",
        pts: pts,
        w: (s["w"] as? NSNumber)?.floatValue ?? 0,
        d: (s["d"] as? NSNumber)?.floatValue ?? 0,
        r: (s["r"] as? NSNumber)?.floatValue ?? 0,
        y: (s["y"] as? NSNumber)?.floatValue ?? 0,
        text: s["text"] as? String ?? "",
        after: s["after"] as? String,
        last: Set(lastArr)
      )
    }

    var model: ValeriaSceneModel? = nil
    if let m = root["model"] as? [String: Any] {
      let rawSteps = m["steps"] as? [[String: Any]] ?? []
      let steps: [ValeriaSceneStep] = rawSteps.map { st in
        let pcs = (st["pieces"] as? [[String: Any]] ?? []).map(parsePiece)
        let rawArrows = st["arrows"] as? [[[Any]]] ?? []
        let arrows: [(SIMD3<Float>, SIMD3<Float>)] = rawArrows.compactMap { pair in
          guard pair.count >= 2 else { return nil }
          let a = SIMD3<Float>(flt(pair[0], 0), flt(pair[0], 1), flt(pair[0], 2))
          let b = SIMD3<Float>(flt(pair[1], 0), flt(pair[1], 1), flt(pair[1], 2))
          return (a, b)
        }
        let rawLua = st["lua"] as? [[String: Any]] ?? []
        let luas: [ValeriaSceneLua] = rawLua.map { l in
          let p = l["p"] as? [Any]
          return ValeriaSceneLua(
            x: flt(p, 0),
            y: flt(p, 1),
            z: flt(p, 2),
            rotDeg: (l["r"] as? NSNumber)?.floatValue ?? 0
          )
        }
        return ValeriaSceneStep(
          label: st["label"] as? String ?? "",
          hint: st["hint"] as? String ?? "",
          pieces: pcs,
          arrows: arrows,
          lua: luas
        )
      }
      let luaParts = (m["luaParts"] as? [[String: Any]] ?? []).map(parsePiece)
      model = ValeriaSceneModel(steps: steps, luaParts: luaParts)
    }

    return ValeriaSceneSpec(
      title: root["title"] as? String ?? "",
      placeHint: root["placeHint"] as? String ?? "",
      searchHint: root["searchHint"] as? String ?? "",
      closeLabel: root["closeLabel"] as? String ?? "OK",
      replaceLabel: root["replaceLabel"] as? String ?? "",
      luaPrefix: root["luaPrefix"] as? String ?? "",
      events: events,
      shapes: shapes,
      model: model,
      playLabel: root["playLabel"] as? String ?? "▶",
      hideLabel: root["hideLabel"] as? String ?? "",
      showLabel: root["showLabel"] as? String ?? ""
    )
  }
}

// MARK: - Overlay 2D (flechas del manual y efectos sobre la mesa)

private final class ValeriaArOverlayView: UIView {
  weak var arView: ARSCNView?
  weak var anchorNode: SCNNode?
  var spec: ValeriaSceneSpec?
  var confirmed: Set<String> = []
  var lastEvent: String?
  var stepIndex: Int = 0
  var modelShown: Bool = true
  var timeSeconds: Double = 0

  private let turq = UIColor(red: 0x00 / 255.0, green: 0xC4 / 255.0, blue: 0xBE / 255.0, alpha: 1)
  private let amber = UIColor(red: 0xFF / 255.0, green: 0xB5 / 255.0, blue: 0x47 / 255.0, alpha: 1)
  private let pieceFill = UIColor(red: 0xEF / 255.0, green: 0xEA / 255.0, blue: 0xE0 / 255.0, alpha: 0.80)
  private let pieceStroke = UIColor(red: 0xB9 / 255.0, green: 0xB2 / 255.0, blue: 0xA6 / 255.0, alpha: 1)

  override init(frame: CGRect) {
    super.init(frame: frame)
    backgroundColor = .clear
    isUserInteractionEnabled = false
  }

  required init?(coder: NSCoder) { nil }

  private func project(localX x: Float, y: Float, z: Float) -> CGPoint? {
    guard let arView = arView, let anchorNode = anchorNode else { return nil }
    let world = anchorNode.convertPosition(SCNVector3(x, y, z), to: nil)
    let p = arView.projectPoint(world)
    guard p.z < 1.0, p.z > 0.0 else { return nil }
    return CGPoint(x: CGFloat(p.x), y: CGFloat(p.y))
  }

  override func draw(_ rect: CGRect) {
    guard let ctx = UIGraphicsGetCurrentContext(),
          let spec = spec,
          anchorNode != nil else { return }

    let steps = spec.model?.steps ?? []
    let playing = stepIndex >= steps.count

    if !playing && modelShown && stepIndex < steps.count {
      for (a, b) in steps[stepIndex].arrows {
        guard let pa = project(localX: a.x, y: a.y, z: a.z),
              let pb = project(localX: b.x, y: b.y, z: b.z) else { continue }
        drawArrow(ctx: ctx, from: pa, to: pb, color: amber)
      }
    }

    if playing {
      for shape in spec.shapes where shape.isVisible(confirmed: confirmed, lastEvent: lastEvent) {
        drawShape(ctx: ctx, shape: shape)
      }
    }
  }

  private func drawArrow(ctx: CGContext, from a: CGPoint, to b: CGPoint, color: UIColor) {
    ctx.saveGState()
    ctx.setStrokeColor(color.cgColor)
    ctx.setLineWidth(4.5)
    ctx.setLineCap(.round)
    ctx.move(to: a)
    ctx.addLine(to: b)
    let ang = atan2(b.y - a.y, b.x - a.x)
    let head: CGFloat = 15
    for side in [-0.5, 0.5] as [CGFloat] {
      let p = CGPoint(x: b.x - head * cos(ang + side), y: b.y - head * sin(ang + side))
      ctx.move(to: b)
      ctx.addLine(to: p)
    }
    ctx.strokePath()
    ctx.restoreGState()
  }

  private func drawLabel(_ text: String, at point: CGPoint) {
    guard !text.isEmpty else { return }
    let shadow = NSShadow()
    shadow.shadowColor = UIColor.black
    shadow.shadowOffset = CGSize(width: 0, height: 1)
    shadow.shadowBlurRadius = 3
    let attrs: [NSAttributedString.Key: Any] = [
      .font: UIFont.boldSystemFont(ofSize: 15),
      .foregroundColor: UIColor.white,
      .shadow: shadow,
    ]
    let str = NSAttributedString(string: text, attributes: attrs)
    let sz = str.size()
    str.draw(at: CGPoint(x: point.x - sz.width / 2, y: point.y - sz.height / 2))
  }

  private func drawShape(ctx: CGContext, shape s: ValeriaSceneShape) {
    let color: UIColor = s.style == "warn" ? amber : (s.style == "piece" ? pieceStroke : turq)
    let isDashed = (s.style == "ghost" || s.style == "warn")

    switch s.kind {
    case "tile":
      guard let first = s.pts.first else { return }
      let (x, z) = first
      let rawCorners: [(Float, Float)] = [(x, z), (x + s.w, z), (x + s.w, z + s.d), (x, z + s.d)]
      let corners = rawCorners.compactMap { project(localX: $0.0, y: s.y, z: $0.1) }
      guard corners.count == 4 else { return }
      ctx.saveGState()
      let path = UIBezierPath()
      path.move(to: corners[0])
      for c in corners.dropFirst() { path.addLine(to: c) }
      path.close()
      if s.style == "piece" { pieceFill.setFill(); path.fill() }
      if s.style == "light" { turq.withAlphaComponent(0.28).setFill(); path.fill() }
      color.setStroke()
      path.lineWidth = 2.5
      if isDashed { path.setLineDash([8, 6], count: 2, phase: 0) }
      path.stroke()
      ctx.restoreGState()
      if !s.text.isEmpty, let c = project(localX: x + s.w / 2, y: s.y, z: z + s.d + 0.02) {
        drawLabel(s.text, at: c)
      }

    case "circle", "rings":
      guard let first = s.pts.first else { return }
      let (x, z) = first
      let rings = s.kind == "rings" ? 3 : 1
      for k in 0..<rings {
        let grow: Float = s.kind == "rings" ? Float((timeSeconds * 0.6 + Double(k) / 3.0).truncatingRemainder(dividingBy: 1.0)) : 0
        let rr = s.r * (1.0 + grow * 1.6)
        var pts: [CGPoint] = []
        for i in 0...32 {
          let a = Double(i) / 32.0 * 2.0 * Double.pi
          guard let p = project(localX: x + rr * Float(cos(a)), y: s.y, z: z + rr * Float(sin(a))) else { return }
          pts.append(p)
        }
        guard pts.count > 2 else { return }
        ctx.saveGState()
        let path = UIBezierPath()
        path.move(to: pts[0])
        for p in pts.dropFirst() { path.addLine(to: p) }
        path.close()
        let alpha: CGFloat = s.kind == "rings" ? CGFloat(1.0 - grow) : 1.0
        if s.style == "piece" && s.kind == "circle" { pieceFill.setFill(); path.fill() }
        color.withAlphaComponent(alpha).setStroke()
        path.lineWidth = 2.5
        if isDashed { path.setLineDash([8, 6], count: 2, phase: 0) }
        path.stroke()
        ctx.restoreGState()
      }
      if !s.text.isEmpty, let c = project(localX: x, y: s.y, z: z + s.r + 0.025) {
        drawLabel(s.text, at: c)
      }

    case "line", "flow":
      let pts = s.pts.compactMap { project(localX: $0.0, y: s.y, z: $0.1) }
      guard pts.count >= 2 else { return }
      ctx.saveGState()
      let path = UIBezierPath()
      path.move(to: pts[0])
      for p in pts.dropFirst() { path.addLine(to: p) }
      color.setStroke()
      path.lineWidth = s.kind == "flow" ? 6.0 : 2.8
      if s.kind == "flow" {
        let phase = CGFloat((-(timeSeconds * 60.0)).truncatingRemainder(dividingBy: 26.0))
        path.setLineDash([16, 10], count: 2, phase: phase)
      } else if isDashed {
        path.setLineDash([8, 6], count: 2, phase: 0)
      }
      path.stroke()
      ctx.restoreGState()

    case "arrow":
      guard s.pts.count >= 2,
            let a = project(localX: s.pts[0].0, y: s.y, z: s.pts[0].1),
            let b = project(localX: s.pts[1].0, y: s.y, z: s.pts[1].1) else { return }
      drawArrow(ctx: ctx, from: a, to: b, color: color)

    case "label":
      guard let first = s.pts.first,
            let c = project(localX: first.0, y: s.y, z: first.1) else { return }
      drawLabel(s.text, at: c)

    default:
      break
    }
  }
}

// MARK: - ViewController de escena ARKit + SceneKit

final class ValeriaArSceneViewController: UIViewController, ARSCNViewDelegate {
  private let spec: ValeriaSceneSpec
  private let onEvent: (String) -> Void
  private let onFinish: (String, [String], String?) -> Void

  private let arView = ARSCNView(frame: .zero)
  private let overlayView = ValeriaArOverlayView(frame: .zero)
  private let meshLoader = ValeriaArMeshLoader()

  private var anchorNode: SCNNode?
  private var modelContainerNode: SCNNode?
  private var floatingNodes: [(node: SCNNode, baseY: Float)] = []

  private var tableSeen = false
  private var anchored = false
  private var stepIndex = 0
  private var modelShown = true
  private var confirmed: Set<String> = []
  private var confirmedOrder: [String] = []
  private var lastEvent: String?
  private var finished = false

  // UI
  private let topLeftStack = UIStackView()
  private let closeButton = UIButton(type: .system)
  private let replaceButton = UIButton(type: .system)
  private let toggleModelButton = UIButton(type: .system)
  private let titleLabel = UILabel()
  private let bottomPanel = UIView()
  private let hintLabel = UILabel()
  private let stepsScroll = UIScrollView()
  private let stepsStack = UIStackView()
  private let eventsScroll = UIScrollView()
  private let eventsStack = UIStackView()

  private let turq = UIColor(red: 0x00 / 255.0, green: 0xC4 / 255.0, blue: 0xBE / 255.0, alpha: 1)
  private let ink = UIColor(red: 0x0B / 255.0, green: 0x12 / 255.0, blue: 0x20 / 255.0, alpha: 1)

  init(
    spec: ValeriaSceneSpec,
    onEvent: @escaping (String) -> Void,
    onFinish: @escaping (String, [String], String?) -> Void
  ) {
    self.spec = spec
    self.onEvent = onEvent
    self.onFinish = onFinish
    super.init(nibName: nil, bundle: nil)
    modalPresentationStyle = .fullScreen
  }

  required init?(coder: NSCoder) { nil }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black

    setupArView()
    setupOverlay()
    setupControls()
    refreshControls()
  }

  override func viewWillAppear(_ animated: Bool) {
    super.viewWillAppear(animated)
    UIApplication.shared.isIdleTimerDisabled = true
    let config = ARWorldTrackingConfiguration()
    config.planeDetection = [.horizontal]
    config.environmentTexturing = .automatic
    arView.session.run(config, options: [.resetTracking, .removeExistingAnchors])
  }

  override func viewWillDisappear(_ animated: Bool) {
    super.viewWillDisappear(animated)
    arView.session.pause()
    UIApplication.shared.isIdleTimerDisabled = false
  }

  private func setupArView() {
    arView.translatesAutoresizingMaskIntoConstraints = false
    arView.delegate = self
    arView.automaticallyUpdatesLighting = true
    arView.autoenablesDefaultLighting = true
    arView.scene = SCNScene()
    view.addSubview(arView)
    NSLayoutConstraint.activate([
      arView.topAnchor.constraint(equalTo: view.topAnchor),
      arView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
      arView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      arView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
    ])

    let tap = UITapGestureRecognizer(target: self, action: #selector(handleSceneTap(_:)))
    arView.addGestureRecognizer(tap)
  }

  private func setupOverlay() {
    overlayView.translatesAutoresizingMaskIntoConstraints = false
    overlayView.arView = arView
    overlayView.spec = spec
    view.addSubview(overlayView)
    NSLayoutConstraint.activate([
      overlayView.topAnchor.constraint(equalTo: view.topAnchor),
      overlayView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
      overlayView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      overlayView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
    ])
  }

  private func styleChip(_ btn: UIButton, title: String, selected: Bool = false) {
    btn.setTitle(title, for: .normal)
    btn.setTitleColor(ink, for: .normal)
    btn.titleLabel?.font = UIFont.boldSystemFont(ofSize: 15)
    btn.backgroundColor = selected ? turq : .white
    btn.layer.cornerRadius = 14
    btn.contentEdgeInsets = UIEdgeInsets(top: 10, left: 14, bottom: 10, right: 14)
  }

  private func setupControls() {
    topLeftStack.axis = .horizontal
    topLeftStack.spacing = 8
    topLeftStack.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(topLeftStack)

    styleChip(closeButton, title: spec.closeLabel.isEmpty ? "OK" : spec.closeLabel)
    closeButton.addTarget(self, action: #selector(handleClose), for: .touchUpInside)
    topLeftStack.addArrangedSubview(closeButton)

    styleChip(replaceButton, title: spec.replaceLabel)
    replaceButton.addTarget(self, action: #selector(handleReplace), for: .touchUpInside)
    topLeftStack.addArrangedSubview(replaceButton)

    styleChip(toggleModelButton, title: spec.hideLabel)
    toggleModelButton.addTarget(self, action: #selector(handleToggleModel), for: .touchUpInside)
    topLeftStack.addArrangedSubview(toggleModelButton)

    titleLabel.translatesAutoresizingMaskIntoConstraints = false
    titleLabel.text = spec.title
    titleLabel.textColor = .white
    titleLabel.font = UIFont.boldSystemFont(ofSize: 16)
    titleLabel.backgroundColor = UIColor.black.withAlphaComponent(0.55)
    titleLabel.layer.cornerRadius = 10
    titleLabel.layer.masksToBounds = true
    titleLabel.textAlignment = .center
    titleLabel.isHidden = spec.title.isEmpty
    view.addSubview(titleLabel)

    bottomPanel.translatesAutoresizingMaskIntoConstraints = false
    bottomPanel.backgroundColor = ink.withAlphaComponent(0.84)
    view.addSubview(bottomPanel)

    let bottomStack = UIStackView()
    bottomStack.axis = .vertical
    bottomStack.spacing = 8
    bottomStack.translatesAutoresizingMaskIntoConstraints = false
    bottomPanel.addSubview(bottomStack)

    hintLabel.textColor = .white
    hintLabel.font = UIFont.systemFont(ofSize: 15, weight: .semibold)
    hintLabel.numberOfLines = 0
    bottomStack.addArrangedSubview(hintLabel)

    stepsScroll.showsHorizontalScrollIndicator = false
    stepsStack.axis = .horizontal
    stepsStack.spacing = 8
    stepsStack.translatesAutoresizingMaskIntoConstraints = false
    stepsScroll.addSubview(stepsStack)
    NSLayoutConstraint.activate([
      stepsStack.topAnchor.constraint(equalTo: stepsScroll.topAnchor),
      stepsStack.bottomAnchor.constraint(equalTo: stepsScroll.bottomAnchor),
      stepsStack.leadingAnchor.constraint(equalTo: stepsScroll.leadingAnchor),
      stepsStack.trailingAnchor.constraint(equalTo: stepsScroll.trailingAnchor),
      stepsStack.heightAnchor.constraint(equalTo: stepsScroll.heightAnchor),
    ])
    bottomStack.addArrangedSubview(stepsScroll)

    eventsScroll.showsHorizontalScrollIndicator = false
    eventsStack.axis = .horizontal
    eventsStack.spacing = 8
    eventsStack.translatesAutoresizingMaskIntoConstraints = false
    eventsScroll.addSubview(eventsStack)
    NSLayoutConstraint.activate([
      eventsStack.topAnchor.constraint(equalTo: eventsScroll.topAnchor),
      eventsStack.bottomAnchor.constraint(equalTo: eventsScroll.bottomAnchor),
      eventsStack.leadingAnchor.constraint(equalTo: eventsScroll.leadingAnchor),
      eventsStack.trailingAnchor.constraint(equalTo: eventsScroll.trailingAnchor),
      eventsStack.heightAnchor.constraint(equalTo: eventsScroll.heightAnchor),
    ])
    bottomStack.addArrangedSubview(eventsScroll)

    let safe = view.safeAreaLayoutGuide
    NSLayoutConstraint.activate([
      topLeftStack.topAnchor.constraint(equalTo: safe.topAnchor, constant: 12),
      topLeftStack.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 14),

      titleLabel.topAnchor.constraint(equalTo: safe.topAnchor, constant: 14),
      titleLabel.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -14),
      titleLabel.widthAnchor.constraint(lessThanOrEqualToConstant: 240),

      bottomPanel.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      bottomPanel.trailingAnchor.constraint(equalTo: view.trailingAnchor),
      bottomPanel.bottomAnchor.constraint(equalTo: view.bottomAnchor),

      bottomStack.topAnchor.constraint(equalTo: bottomPanel.topAnchor, constant: 12),
      bottomStack.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 14),
      bottomStack.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -14),
      bottomStack.bottomAnchor.constraint(equalTo: safe.bottomAnchor, constant: -10),
    ])
  }

  private func refreshControls() {
    replaceButton.isHidden = !(anchored && !spec.replaceLabel.isEmpty)
    toggleModelButton.isHidden = !(anchored && spec.model != nil && !spec.hideLabel.isEmpty)
    toggleModelButton.setTitle(modelShown ? spec.hideLabel : spec.showLabel, for: .normal)

    let steps = spec.model?.steps ?? []
    let playing = stepIndex >= steps.count
    let current = spec.events.first { $0.id == lastEvent }

    if !anchored && !tableSeen {
      hintLabel.text = spec.searchHint
    } else if !anchored {
      hintLabel.text = spec.placeHint
    } else if !playing {
      hintLabel.text = steps[stepIndex].hint
    } else if let cur = current {
      let suffix = cur.face.isEmpty ? "" : "   ·   \(spec.luaPrefix)\(cur.face)"
      hintLabel.text = cur.prompt + suffix
    } else {
      hintLabel.text = spec.events.first?.prompt ?? ""
    }

    stepsStack.arrangedSubviews.forEach { $0.removeFromSuperview() }
    stepsScroll.isHidden = !(anchored && !steps.isEmpty)
    if anchored && !steps.isEmpty {
      for (idx, st) in steps.enumerated() {
        let btn = UIButton(type: .system)
        styleChip(btn, title: st.label, selected: stepIndex == idx)
        btn.tag = idx
        btn.addTarget(self, action: #selector(handleStepTap(_:)), for: .touchUpInside)
        stepsStack.addArrangedSubview(btn)
      }
      let playBtn = UIButton(type: .system)
      styleChip(playBtn, title: spec.playLabel, selected: playing)
      playBtn.tag = steps.count
      playBtn.addTarget(self, action: #selector(handleStepTap(_:)), for: .touchUpInside)
      stepsStack.addArrangedSubview(playBtn)
    }

    eventsStack.arrangedSubviews.forEach { $0.removeFromSuperview() }
    eventsScroll.isHidden = !(anchored && playing && !spec.events.isEmpty)
    if anchored && playing {
      for (idx, ev) in spec.events.enumerated() {
        let done = confirmed.contains(ev.id)
        let btn = UIButton(type: .system)
        styleChip(btn, title: done ? "\(ev.label) ✓" : ev.label, selected: lastEvent == ev.id)
        btn.tag = idx
        btn.addTarget(self, action: #selector(handleEventTap(_:)), for: .touchUpInside)
        eventsStack.addArrangedSubview(btn)
      }
    }

    overlayView.confirmed = confirmed
    overlayView.lastEvent = lastEvent
    overlayView.stepIndex = stepIndex
    overlayView.modelShown = modelShown
    rebuildModelNodes()
  }

  private func rebuildModelNodes() {
    modelContainerNode?.removeFromParentNode()
    modelContainerNode = nil
    floatingNodes.removeAll()

    guard anchored,
          modelShown,
          let anchorNode = anchorNode,
          let model = spec.model,
          !model.steps.isEmpty else { return }

    let playing = stepIndex >= model.steps.count
    let st = model.steps[min(max(stepIndex, 0), model.steps.count - 1)]
    let container = SCNNode()

    for pc in st.pieces {
      guard let baseGeom = meshLoader.geometry(named: pc.mesh)?.copy() as? SCNGeometry else { continue }
      let mat = SCNMaterial()
      let alpha: CGFloat = playing ? 0.45 : (pc.placed ? 0.80 : 1.0)
      mat.diffuse.contents = UIColor(red: pc.r, green: pc.g, blue: pc.b, alpha: alpha)
      mat.isDoubleSided = true
      baseGeom.materials = [mat]

      let node = SCNNode(geometry: baseGeom)
      node.position = SCNVector3(pc.x, pc.y, pc.z)
      container.addChildNode(node)
      if !playing && !pc.placed {
        floatingNodes.append((node: node, baseY: pc.y))
      }
    }

    for l in st.lua {
      let luaGroup = SCNNode()
      luaGroup.position = SCNVector3(l.x, l.y, l.z)
      luaGroup.eulerAngles = SCNVector3(0, l.rotDeg * Float.pi / 180.0, 0)
      let alpha: CGFloat = playing ? 0.55 : 0.92
      for part in model.luaParts {
        guard let baseGeom = meshLoader.geometry(named: part.mesh)?.copy() as? SCNGeometry else { continue }
        let mat = SCNMaterial()
        mat.diffuse.contents = UIColor(red: part.r, green: part.g, blue: part.b, alpha: alpha)
        mat.isDoubleSided = true
        baseGeom.materials = [mat]
        let partNode = SCNNode(geometry: baseGeom)
        partNode.position = SCNVector3(part.x, part.y, part.z)
        luaGroup.addChildNode(partNode)
      }
      container.addChildNode(luaGroup)
    }

    anchorNode.addChildNode(container)
    modelContainerNode = container
  }

  // MARK: - Acciones

  @objc private func handleSceneTap(_ gr: UITapGestureRecognizer) {
    guard !anchored else { return }
    let pt = gr.location(in: arView)
    guard let query = arView.raycastQuery(from: pt, allowing: .existingPlaneGeometry, alignment: .horizontal)
            ?? arView.raycastQuery(from: pt, allowing: .estimatedPlane, alignment: .horizontal),
          let hit = arView.session.raycast(query).first else { return }

    let hitPos = hit.worldTransform.columns.3
    var yaw: Float = 0
    if let camTransform = arView.session.currentFrame?.camera.transform {
      let camPos = camTransform.columns.3
      yaw = atan2(camPos.x - hitPos.x, camPos.z - hitPos.z)
    }

    let root = SCNNode()
    root.position = SCNVector3(hitPos.x, hitPos.y, hitPos.z)
    root.eulerAngles = SCNVector3(0, yaw, 0)
    arView.scene.rootNode.addChildNode(root)
    anchorNode = root
    overlayView.anchorNode = root
    anchored = true
    refreshControls()
  }

  @objc private func handleStepTap(_ sender: UIButton) {
    stepIndex = sender.tag
    refreshControls()
  }

  @objc private func handleEventTap(_ sender: UIButton) {
    let idx = sender.tag
    guard idx >= 0, idx < spec.events.count else { return }
    let id = spec.events[idx].id
    if !confirmed.contains(id) {
      confirmed.insert(id)
      confirmedOrder.append(id)
    }
    lastEvent = id
    onEvent(id)
    refreshControls()
  }

  @objc private func handleReplace() {
    anchorNode?.removeFromParentNode()
    anchorNode = nil
    modelContainerNode = nil
    floatingNodes.removeAll()
    overlayView.anchorNode = nil
    anchored = false
    refreshControls()
  }

  @objc private func handleToggleModel() {
    modelShown.toggle()
    refreshControls()
  }

  @objc private func handleClose() {
    finish(outcome: "completed", reason: nil)
  }

  private func finish(outcome: String, reason: String?) {
    guard !finished else { return }
    finished = true
    let confirmedList = confirmedOrder
    dismiss(animated: true) { [onFinish] in
      onFinish(outcome, confirmedList, reason)
    }
  }

  // MARK: - ARSCNViewDelegate

  func renderer(_ renderer: SCNSceneRenderer, didAdd node: SCNNode, for anchor: ARAnchor) {
    if anchor is ARPlaneAnchor && !tableSeen {
      DispatchQueue.main.async { [weak self] in
        guard let self = self, !self.tableSeen else { return }
        self.tableSeen = true
        self.refreshControls()
      }
    }
  }

  func renderer(_ renderer: SCNSceneRenderer, updateAtTime time: TimeInterval) {
    if !floatingNodes.isEmpty {
      let bob = Float(0.006 * sin(time * 2.63))
      for item in floatingNodes {
        item.node.position.y = item.baseY + bob
      }
    }
    DispatchQueue.main.async { [weak self] in
      guard let self = self else { return }
      self.overlayView.timeSeconds = time
      self.overlayView.setNeedsDisplay()
    }
  }
}
