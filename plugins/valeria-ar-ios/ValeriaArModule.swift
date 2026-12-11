import Foundation
import UIKit
import AVFoundation
import ARKit
#if canImport(React)
import React
#endif

/// Módulo nativo iOS equivalente a `ValeriaArModule.kt` (Android).
/// Mantiene exactamente el mismo contrato que `src/valeriaArBridge.ts`:
///   - `isSupported()` (síncrono): `true` solo si `ARWorldTrackingConfiguration.isSupported`.
///   - `openScene(specJson)`: cámara trasera ARKit + mallas `.vmesh` 1:1 + eventos en vivo (`ValeriaArSceneEvent`).
///   - Resto de métodos del contrato (`launch`, `runAptitudeTest`, etc.) para compatibilidad total.
@objc(ValeriaAr)
final class ValeriaArModule: RCTEventEmitter {
  private var hasListeners = false
  private var skipLabel = "Saltar calentamiento"
  private weak var activeController: ValeriaArSceneViewController?
  private var pendingResolve: RCTPromiseResolveBlock?

  @objc override static func requiresMainQueueSetup() -> Bool { false }

  override func supportedEvents() -> [String]! {
    return ["ValeriaArSceneEvent"]
  }

  override func startObserving() {
    hasListeners = true
  }

  override func stopObserving() {
    hasListeners = false
  }

  @objc func isSupported() -> NSNumber {
    return NSNumber(value: ARWorldTrackingConfiguration.isSupported)
  }

  @objc func setAptitudeSkipLabel(_ label: String) {
    skipLabel = label
  }

  @objc func cancelPending(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async { [weak self] in
      if let prev = self?.pendingResolve {
        self?.pendingResolve = nil
        prev(["outcome": "aborted", "confirmed": []])
      }
      self?.activeController?.dismiss(animated: false)
      self?.activeController = nil
      resolve(true)
    }
  }

  @objc func openScene(
    _ specJson: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard ARWorldTrackingConfiguration.isSupported else {
      resolve(["outcome": "unsupported", "confirmed": [], "reason": "DEVICE_NOT_SUPPORTED"])
      return
    }

    let presentScene = { [weak self] in
      guard let self = self else { return }
      guard let host = Self.topViewController() else {
        resolve(["outcome": "aborted", "confirmed": []])
        return
      }
      if let prev = self.pendingResolve {
        self.pendingResolve = nil
        prev(["outcome": "aborted", "confirmed": []])
      }
      self.pendingResolve = resolve
      let spec = ValeriaSceneSpec.parse(jsonString: specJson)
      let vc = ValeriaArSceneViewController(
        spec: spec,
        onEvent: { [weak self] eventId in
          guard let self = self, self.hasListeners else { return }
          self.sendEvent(withName: "ValeriaArSceneEvent", body: ["eventId": eventId])
        },
        onFinish: { [weak self] outcome, confirmed, reason in
          guard let self = self else { return }
          let cb = self.pendingResolve
          self.pendingResolve = nil
          self.activeController = nil
          var payload: [String: Any] = ["outcome": outcome, "confirmed": confirmed]
          if let r = reason { payload["reason"] = r }
          cb?(payload)
        }
      )
      self.activeController = vc
      host.present(vc, animated: true)
    }

    switch AVCaptureDevice.authorizationStatus(for: .video) {
    case .authorized:
      DispatchQueue.main.async(execute: presentScene)
    case .notDetermined:
      AVCaptureDevice.requestAccess(for: .video) { granted in
        DispatchQueue.main.async {
          if granted { presentScene() }
          else { resolve(["outcome": "denied", "confirmed": []]) }
        }
      }
    default:
      resolve(["outcome": "denied", "confirmed": []])
    }
  }

  // MARK: - Métodos del contrato legado (AR-1..AR-6 no ofrecidos en la app)

  @objc func launch(
    _ config: NSDictionary,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(["outcome": "aborted", "trials": []])
  }

  @objc func runAptitudeTest(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve([
      "outcome": "unsupported",
      "reason": "DEVICE_NOT_SUPPORTED",
      "permanent": !ARWorldTrackingConfiguration.isSupported,
    ])
  }

  @objc func calibrate(
    _ patientKey: String,
    pointerSource: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(["rmsPx": 0, "rmsDeg": 0])
  }

  @objc func hasCalibration(
    _ patientKey: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(false)
  }

  @objc func openDiagnostics(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(false)
  }

  @objc func installReviewProfile(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(Self.syntheticProfile(review: true, provisional: false))
  }

  @objc func installProvisionalProfile(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(Self.syntheticProfile(review: false, provisional: true))
  }

  private static func syntheticProfile(review: Bool, provisional: Bool) -> [String: Any] {
    return [
      "level": "C",
      "probes": [
        "fpsP5": 0,
        "thermalSlope": 1,
        "thermalStatus": 0,
        "timestampSource": "unknown",
        "pointerRmsDeg": 0,
        "imuAvailable": false,
        "screenWidthMm": 0,
        "screenHeightMm": 0,
        "achievableSeparationDeg": 0,
      ],
      "manufacturer": "Apple",
      "model": UIDevice.current.model,
      "osVersion": "iOS \(UIDevice.current.systemVersion)",
      "signalEngine": "arkit",
      "platform": "ios",
      "measuredAt": Int64(Date().timeIntervalSince1970 * 1000),
      "review": review,
      "provisional": provisional,
    ]
  }

  private static func topViewController() -> UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let window = scenes.flatMap { $0.windows }.first { $0.isKeyWindow }
    var top = window?.rootViewController
    while let presented = top?.presentedViewController {
      top = presented
    }
    return top
  }
}
