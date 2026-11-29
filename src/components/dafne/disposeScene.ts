import type { InstancedMesh, Material, Mesh, Object3D } from 'three';

export function disposeScene(root: Object3D) {
  const geometries = new Set<{ dispose: () => void }>();
  const materials = new Set<Material>();

  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    if ((mesh as InstancedMesh).isInstancedMesh) (mesh as InstancedMesh).dispose();
    geometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
    }
  });

  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}
