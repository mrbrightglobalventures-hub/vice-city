import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export type AssetSlotId =
  | 'vehicle_limo'
  | 'human_male'
  | 'human_female'
  | 'vehicle_sports'
  | 'vehicle_sedan'
  | 'vehicle_suv'
  | 'vehicle_truck'
  | 'vehicle_motorcycle'
  | 'vehicle_bicycle'
  | 'building_villa'
  | 'building_tower';

export interface AssetSlotSpec {
  id: AssetSlotId;
  label: string;
  recommendedPath: string;
  targetHeightM: number;
  targetLengthM?: number;
  supportsSkeletalAnimations: boolean;
}

export const ASSET_MANIFEST: Record<AssetSlotId, AssetSlotSpec> = {
  vehicle_limo: {
    id: 'vehicle_limo',
    label: 'White Wedding Limousine (limo.glb)',
    recommendedPath: '/src/assets/limo.glb',
    targetHeightM: 1.52,
    targetLengthM: 7.6,
    supportsSkeletalAnimations: false,
  },
  human_male: {
    id: 'human_male',
    label: 'Realistic Male Rig (GLB)',
    recommendedPath: '/assets/models/human_male.glb',
    targetHeightM: 1.78,
    supportsSkeletalAnimations: true,
  },
  human_female: {
    id: 'human_female',
    label: 'Realistic Female Rig (GLB)',
    recommendedPath: '/assets/models/human_female.glb',
    targetHeightM: 1.68,
    supportsSkeletalAnimations: true,
  },
  vehicle_sports: {
    id: 'vehicle_sports',
    label: 'Modern Sports / Supercar (GLB)',
    recommendedPath: '/assets/models/vehicle_sports.glb',
    targetHeightM: 1.25,
    targetLengthM: 4.55,
    supportsSkeletalAnimations: false,
  },
  vehicle_sedan: {
    id: 'vehicle_sedan',
    label: 'Modern Sedan / EV (GLB)',
    recommendedPath: '/assets/models/vehicle_sedan.glb',
    targetHeightM: 1.45,
    targetLengthM: 4.78,
    supportsSkeletalAnimations: false,
  },
  vehicle_suv: {
    id: 'vehicle_suv',
    label: 'Modern Luxury SUV (GLB)',
    recommendedPath: '/assets/models/vehicle_suv.glb',
    targetHeightM: 1.82,
    targetLengthM: 4.95,
    supportsSkeletalAnimations: false,
  },
  vehicle_truck: {
    id: 'vehicle_truck',
    label: 'Heavy Truck / Semi (GLB)',
    recommendedPath: '/assets/models/vehicle_truck.glb',
    targetHeightM: 3.45,
    targetLengthM: 9.2,
    supportsSkeletalAnimations: false,
  },
  vehicle_motorcycle: {
    id: 'vehicle_motorcycle',
    label: 'Sport Motorcycle (GLB)',
    recommendedPath: '/assets/models/vehicle_motorcycle.glb',
    targetHeightM: 1.15,
    targetLengthM: 2.15,
    supportsSkeletalAnimations: false,
  },
  vehicle_bicycle: {
    id: 'vehicle_bicycle',
    label: 'Modern Bicycle (GLB)',
    recommendedPath: '/assets/models/vehicle_bicycle.glb',
    targetHeightM: 1.05,
    targetLengthM: 1.75,
    supportsSkeletalAnimations: false,
  },
  building_villa: {
    id: 'building_villa',
    label: 'Modern Villa Architecture (GLB)',
    recommendedPath: '/assets/models/building_villa.glb',
    targetHeightM: 8.5,
    supportsSkeletalAnimations: false,
  },
  building_tower: {
    id: 'building_tower',
    label: 'Commercial Skyscraper (GLB)',
    recommendedPath: '/assets/models/building_tower.glb',
    targetHeightM: 38.0,
    supportsSkeletalAnimations: false,
  },
};

export interface LoadedAssetRecord {
  slot: AssetSlotId;
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  fileName: string;
}

const IDB_NAME = 'vice_city_custom_glb_v1';
const IDB_STORE = 'models';

interface StoredGlbEntry {
  slot: AssetSlotId;
  fileName: string;
  buffer: ArrayBuffer;
}

function openModelDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'slot' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSaveModel(entry: StoredGlbEntry): Promise<void> {
  try {
    const db = await openModelDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage errors on restricted browsers
  }
}

async function idbDeleteModel(slot: AssetSlotId): Promise<void> {
  try {
    const db = await openModelDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(slot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

async function idbLoadAllModels(): Promise<StoredGlbEntry[]> {
  try {
    const db = await openModelDb();
    const list = await new Promise<StoredGlbEntry[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve((req.result as StoredGlbEntry[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list;
  } catch {
    return [];
  }
}

// Optional compile-time bundled .glb discovery under src/assets (zero 404s when empty)
const BUNDLED_GLB_URLS = import.meta.glob('/src/assets/**/*.{glb,gltf}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

class ExternalAssetRegistry {
  private loader: GLTFLoader;
  private loaded = new Map<AssetSlotId, LoadedAssetRecord>();
  private listeners = new Set<() => void>();
  private initialized = false;

  constructor() {
    this.loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    this.loader.setDRACOLoader(draco);
    void this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    // 1. Load bundled assets if any exist in src/assets (e.g., src/assets/limo.glb)
    for (const [path, url] of Object.entries(BUNDLED_GLB_URLS)) {
      const lower = path.toLowerCase();
      if (lower.includes('limo')) {
        try {
          await this.loadFromUrl('vehicle_limo', url, path.split('/').pop());
        } catch {
          // Fallback to procedural
        }
      }
    }

    // 2. Restore any previously uploaded user .glb files from IndexedDB
    const saved = await idbLoadAllModels();
    for (const item of saved) {
      try {
        await this.parseBufferIntoSlot(item.slot, item.buffer, item.fileName, false);
      } catch {
        // Ignore corrupted entry
      }
    }
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  private normalizeModel(gltf: GLTF, spec: AssetSlotSpec): THREE.Group {
    const root = gltf.scene;

    // Enable cast & receive shadows on every mesh in the loaded GLB
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (mat && 'envMapIntensity' in mat) {
            (mat as THREE.MeshStandardMaterial).envMapIntensity = 0.85;
          }
        }
      }
    });

    root.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);

    // If a vehicle GLB was exported sideways (length along X instead of Z), orient along Z
    if (spec.targetLengthM && size.x > size.z * 1.35) {
      root.rotation.y += Math.PI / 2;
      root.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(root);
      box.getSize(size);
    }

    // Auto-scale to realistic real-world proportions in meters
    let scale = 1;
    if (spec.targetLengthM && size.z > 0.001 && size.y > 0.001) {
      const byLength = spec.targetLengthM / size.z;
      const maxHeightScale = (spec.targetHeightM * 1.28) / size.y;
      scale = Math.min(byLength, maxHeightScale);
    } else if (size.y > 0.001) {
      scale = spec.targetHeightM / size.y;
    }
    root.scale.multiplyScalar(scale);
    root.updateMatrixWorld(true);

    // Recompute bounding box and inspect wheel meshes so tires sit cleanly on y = 0
    box = new THREE.Box3().setFromObject(root);
    box.getCenter(center);

    let wheelMinY = Infinity;
    const wheelBox = new THREE.Box3();
    root.traverse((obj) => {
      const name = (obj.name || '').toLowerCase();
      if (/wheel|tire|tyre|rim/.test(name)) {
        wheelBox.setFromObject(obj);
        if (!wheelBox.isEmpty() && wheelBox.min.y < wheelMinY) {
          wheelMinY = wheelBox.min.y;
        }
      }
    });

    const groundY =
      Number.isFinite(wheelMinY) && Math.abs(wheelMinY - box.min.y) < 0.28
        ? wheelMinY
        : box.min.y;

    root.position.set(-center.x, -groundY, -center.z);
    root.updateMatrixWorld(true);

    const wrapper = new THREE.Group();
    wrapper.add(root);
    return wrapper;
  }

  private async parseBufferIntoSlot(
    slot: AssetSlotId,
    buffer: ArrayBuffer,
    fileName: string,
    persist: boolean,
  ): Promise<LoadedAssetRecord> {
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      this.loader.parse(buffer.slice(0), '', resolve, reject);
    });
    const spec = ASSET_MANIFEST[slot];
    const normalized = this.normalizeModel(gltf, spec);
    const record: LoadedAssetRecord = {
      slot,
      scene: normalized,
      animations: gltf.animations ?? [],
      fileName,
    };
    this.loaded.set(slot, record);
    if (persist) {
      await idbSaveModel({ slot, fileName, buffer: buffer.slice(0) });
    }
    this.notify();
    return record;
  }

  async loadFromFile(slot: AssetSlotId, file: File): Promise<LoadedAssetRecord> {
    const buffer = await file.arrayBuffer();
    return this.parseBufferIntoSlot(slot, buffer, file.name, true);
  }

  async loadFromUrl(slot: AssetSlotId, url: string, label?: string): Promise<LoadedAssetRecord> {
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      this.loader.load(url, resolve, undefined, reject);
    });
    const spec = ASSET_MANIFEST[slot];
    const normalized = this.normalizeModel(gltf, spec);
    const record: LoadedAssetRecord = {
      slot,
      scene: normalized,
      animations: gltf.animations ?? [],
      fileName: label ?? url.split('/').pop() ?? `${slot}.glb`,
    };
    this.loaded.set(slot, record);
    this.notify();
    return record;
  }

  clearSlot(slot: AssetSlotId): void {
    this.loaded.delete(slot);
    void idbDeleteModel(slot);
    this.notify();
  }

  hasSlot(slot: AssetSlotId): boolean {
    return this.loaded.has(slot);
  }

  getRecord(slot: AssetSlotId): LoadedAssetRecord | undefined {
    return this.loaded.get(slot);
  }

  cloneInstance(slot: AssetSlotId): { root: THREE.Object3D; animations: THREE.AnimationClip[] } | null {
    const rec = this.loaded.get(slot);
    if (!rec) return null;
    const cloned = SkeletonUtils.clone(rec.scene);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return {
      root: cloned,
      animations: rec.animations,
    };
  }
}

export const assetRegistry = new ExternalAssetRegistry();
