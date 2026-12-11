import Foundation
import SceneKit

/// Carga mallas binarias `.vmesh` (formato `VM01` de `scripts/build-ar-set-models.py`)
/// desde el bundle de iOS (`sets/<nombre>.vmesh`), exactamente el mismo formato que
/// `SetMeshRenderer.kt` en Android:
///   - 4 bytes ASCII `"VM01"`
///   - `Int32` little-endian `count` (vértices de triángulos no indexados)
///   - `count * 24` bytes: `pos(x,y,z)` + `normal(x,y,z)` en `Float32` little-endian (metros)
final class ValeriaArMeshLoader {
  private var cache: [String: SCNGeometry] = [:]

  func geometry(named name: String) -> SCNGeometry? {
    if let existing = cache[name] {
      return existing
    }
    guard let url = resolveUrl(for: name),
          let data = try? Data(contentsOf: url) else {
      return nil
    }
    guard let geom = parseVmesh(data: data) else {
      return nil
    }
    cache[name] = geom
    return geom
  }

  private func resolveUrl(for name: String) -> URL? {
    if let url = Bundle.main.url(forResource: name, withExtension: "vmesh", subdirectory: "sets") {
      return url
    }
    return Bundle.main.url(forResource: name, withExtension: "vmesh")
  }

  private func parseVmesh(data: Data) -> SCNGeometry? {
    guard data.count >= 8 else { return nil }
    let magic = String(data: data.subdata(in: 0..<4), encoding: .ascii)
    guard magic == "VM01" else { return nil }

    let count: Int = data.withUnsafeBytes { raw in
      let v = raw.load(fromByteOffset: 4, as: Int32.self)
      return Int(Int32(littleEndian: v))
    }
    guard count > 0, count % 3 == 0, data.count == 8 + count * 24 else {
      return nil
    }

    let vertexData = data.subdata(in: 8..<data.count)
    let stride = 24

    let positionSource = SCNGeometrySource(
      data: vertexData,
      semantic: .vertex,
      vectorCount: count,
      usesFloatComponents: true,
      componentsPerVector: 3,
      bytesPerComponent: 4,
      dataOffset: 0,
      dataStride: stride
    )

    let normalSource = SCNGeometrySource(
      data: vertexData,
      semantic: .normal,
      vectorCount: count,
      usesFloatComponents: true,
      componentsPerVector: 3,
      bytesPerComponent: 4,
      dataOffset: 12,
      dataStride: stride
    )

    // Triángulos secuenciales (0, 1, 2, ..., count - 1) sin reindexado.
    var indices = [UInt32](repeating: 0, count: count)
    for i in 0..<count {
      indices[i] = UInt32(i)
    }
    let indexData = indices.withUnsafeBufferPointer { Data(buffer: $0) }
    let element = SCNGeometryElement(
      data: indexData,
      primitiveType: .triangles,
      primitiveCount: count / 3,
      bytesPerIndex: MemoryLayout<UInt32>.size
    )

    return SCNGeometry(sources: [positionSource, normalSource], elements: [element])
  }
}
