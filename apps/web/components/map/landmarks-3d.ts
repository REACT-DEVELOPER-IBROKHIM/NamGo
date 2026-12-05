import type { SightFeature } from "@namgo/shared";
import {
  type CustomLayerInterface,
  type Map as MapLibreMap,
  MercatorCoordinate,
} from "maplibre-gl";
import {
  Box3,
  Camera,
  CanvasTexture,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  Scene,
  Texture,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/**
 * Draws each sight's 3D model at its real place and size on a MapLibre map, from minZoom up.
 * Pins stay with CityMap. Ported from the NamGo 3D map kit's landmarks-map.js for MapLibre v5+,
 * which passes render() an options object instead of a matrix.
 */

const LAYER_ID = "landmarks-3d";

type Placed = { scene: Scene; local: Matrix4 };

export type Landmarks3D = {
  /** Settles once every model has loaded or failed */
  ready: Promise<void>;
  remove: () => void;
};

// The models stand on a slab 0.3 m thick, with paving and lawns a few centimetres high on it,
// which on the map look like a card laid on the streets. Everything at or below this height is
// such ground cover. The lowest real part, a theatre step, is 0.3 m high
const GROUND_Y = 0.15;

/**
 * Makes a model sit on the map: removes the triangles of its ground cover, then puts a soft
 * shadow under what is left. The .glb files keep their ground for the preview
 */
function fitToMap(model: Object3D) {
  model.updateMatrixWorld(true);
  const footprint = new Box3();
  const point = new Vector3();
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const { geometry } = object;
    const position = geometry.getAttribute("position");
    const index = geometry.getIndex();
    const vertexAt = (i: number) => (index ? index.getX(i) : i);
    const count = index ? index.count : position.count;
    const kept: number[] = [];
    for (let i = 0; i < count; i += 3) {
      const triangle = [vertexAt(i), vertexAt(i + 1), vertexAt(i + 2)];
      const ys = triangle.map(
        (v) => point.fromBufferAttribute(position, v).applyMatrix4(object.matrixWorld).y,
      );
      if (ys.every((y) => y <= GROUND_Y)) continue;
      kept.push(...triangle);
      for (const v of triangle) {
        footprint.expandByPoint(
          point.fromBufferAttribute(position, v).applyMatrix4(object.matrixWorld),
        );
      }
    }
    geometry.setIndex(kept);
  });
  if (footprint.isEmpty()) return;

  const size = footprint.getSize(new Vector3());
  const centre = footprint.getCenter(new Vector3());
  const shadow = new Mesh(
    new PlaneGeometry(size.x * 1.3, size.z * 1.3),
    new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  // Just above the map, so the two never flicker through each other
  shadow.position.set(centre.x, 0.05, centre.z);
  model.add(shadow);
}

/** A dark middle fading out to nothing at the edges */
function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 8, 32, 32, 32);
    gradient.addColorStop(0, "rgba(20, 20, 20, 0.35)");
    gradient.addColorStop(1, "rgba(20, 20, 20, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

// Model space is Y-up. A warm sky and a sun from the south-east, like a Namangan afternoon
function lightScene(model: Object3D) {
  const scene = new Scene();
  scene.add(new HemisphereLight(0xfff4e0, 0x8a6a4a, 2.2));
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(30, 60, 40);
  scene.add(sun, model);
  return scene;
}

/**
 * From model space to Mercator space. glTF is in metres with +Y up and the facade toward +Z;
 * Mercator has +X east, +Y south and +Z up. At heading 0 the facade faces south, and each
 * degree turns it clockwise seen from above
 */
function modelMatrix({ geometry, properties }: SightFeature) {
  const origin = MercatorCoordinate.fromLngLat(geometry.coordinates, 0);
  const size = origin.meterInMercatorCoordinateUnits() * (properties.model3d?.scale ?? 1);
  const heading = MathUtils.degToRad(properties.model3d?.heading_deg ?? 0);
  return new Matrix4()
    .makeTranslation(origin.x, origin.y, origin.z)
    .scale(new Vector3(size, -size, size))
    .multiply(new Matrix4().makeRotationX(Math.PI / 2))
    .multiply(new Matrix4().makeRotationY(-heading));
}

function dispose(scene: Object3D) {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const { geometry, material } = object;
    geometry?.dispose();
    for (const one of Array.isArray(material) ? material : material ? [material] : []) {
      for (const value of Object.values(one)) {
        if (value instanceof Texture) value.dispose();
      }
      one.dispose();
    }
  });
}

/** Call after the map's load event. Features without a model or a point are skipped */
export function addLandmarks3D({
  map,
  features,
  minZoom = 15,
}: {
  map: MapLibreMap;
  features: SightFeature[];
  minZoom?: number;
}): Landmarks3D {
  const withModels = features.filter(
    (feature) => feature.geometry?.type === "Point" && feature.properties.model3d,
  );
  const camera = new Camera();
  const placed: Placed[] = [];
  let renderer: WebGLRenderer | null = null;
  let isRemoved = false;
  let settle = () => {};
  const ready = new Promise<void>((resolve) => {
    settle = resolve;
  });

  const layer: CustomLayerInterface = {
    id: LAYER_ID,
    type: "custom",
    renderingMode: "3d",
    onAdd(_map, gl) {
      renderer = new WebGLRenderer({ canvas: map.getCanvas(), context: gl });
      renderer.autoClear = false;
      const loader = new GLTFLoader();
      Promise.allSettled(
        withModels.map(async (feature) => {
          const url = feature.properties.model3d?.url ?? "";
          const gltf = await loader.loadAsync(url);
          // Removed while loading: nothing will draw it
          if (isRemoved) return dispose(gltf.scene);
          fitToMap(gltf.scene);
          placed.push({ scene: lightScene(gltf.scene), local: modelMatrix(feature) });
        }),
      ).then((results) => {
        for (const result of results) {
          if (result.status === "rejected")
            console.warn("A 3D model failed to load", result.reason);
        }
        if (!isRemoved) map.triggerRepaint();
        settle();
      });
    },
    // The projection and each model's matrix are multiplied on the CPU in double precision, so
    // the GPU only sees small numbers. Mercator numbers in a float32 matrix make models shake
    render(_gl, { defaultProjectionData }) {
      if (!renderer || map.getZoom() < minZoom) return;
      const projection = new Matrix4().fromArray(defaultProjectionData.mainMatrix);
      for (const { scene, local } of placed) {
        camera.projectionMatrix = projection.clone().multiply(local);
        renderer.resetState();
        renderer.render(scene, camera);
      }
    },
    onRemove() {
      for (const { scene } of placed) dispose(scene);
      placed.length = 0;
      renderer?.dispose();
      renderer = null;
    },
  };

  try {
    map.addLayer(layer);
  } catch (error) {
    // Without its style the map has nowhere to draw. Pins still work
    console.error(error);
  }
  // A removed map has already thrown its layers away
  const onMapRemove = () => {
    isRemoved = true;
  };
  map.once("remove", onMapRemove);

  return {
    ready,
    remove() {
      if (isRemoved) return;
      isRemoved = true;
      map.off("remove", onMapRemove);
      if (map.getLayer(LAYER_ID)) map.removeLayer(LAYER_ID);
    },
  };
}
