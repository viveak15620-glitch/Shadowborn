// Dispose geometry + materials of a removed Object3D subtree.
// Textures are intentionally NOT disposed: CharacterDetails caches and
// shares them across characters, so disposing would break live meshes.
export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const m of mats) m.dispose();
  });
}
