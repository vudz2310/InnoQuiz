import * as THREE from "three";
import type { PetSpecies } from "./pet.types";

export function createPetModel(species: PetSpecies, stage: number) {
  const root = new THREE.Group(),
    geometries: THREE.BufferGeometry[] = [],
    materials: THREE.Material[] = [];
  const colors = {
    owl: 0x818cf8,
    cat: 0xfb923c,
    fox: 0xf97316,
    rabbit: 0xf9a8d4,
    bear: 0xb08968,
    dragon: 0x34d399,
  };
  const color = colors[species];
  function shape(
    geometry: THREE.BufferGeometry,
    color: number,
    scale: [number, number, number],
    position: [number, number, number],
    parent: THREE.Group = root,
  ) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.68 });
    geometries.push(geometry);
    materials.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(...scale);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  }
  const ball = (
    color: number,
    scale: [number, number, number],
    position: [number, number, number],
    parent = root,
  ) =>
    shape(new THREE.SphereGeometry(1, 28, 18), color, scale, position, parent);
  ball(
    color,
    species === "owl" ? [0.79, 0.83, 0.62] : [0.64, 0.66, 0.52],
    [0, -0.1, 0],
  );
  if (species !== "owl") ball(color, [0.73, 0.63, 0.56], [0, 0.43, 0.08]);
  ball(0xfff7ed, [0.46, 0.47, 0.13], [0, -0.17, 0.47]);
  const faceY = species === "owl" ? 0.23 : 0.48;
  for (const side of [-1, 1]) {
    ball(
      species === "owl" ? 0xfbbf24 : color,
      [0.23, 0.12, 0.28],
      [side * 0.32, -0.75, 0.18],
    );
    if (species === "rabbit") {
      const ear = ball(color, [0.17, 0.6, 0.15], [side * 0.34, 1.18, 0.02]);
      ear.rotation.z = side * -0.15;
      const inner = ball(
        0xfb7185,
        [0.09, 0.41, 0.035],
        [side * 0.36, 1.22, 0.15],
      );
      inner.rotation.z = side * -0.15;
    } else if (species === "bear") {
      ball(color, [0.24, 0.24, 0.16], [side * 0.55, 0.94, 0]);
      ball(0xf5d0a9, [0.13, 0.13, 0.04], [side * 0.55, 0.95, 0.15]);
    } else if (species === "dragon") {
      const horn = shape(
        new THREE.ConeGeometry(0.15, 0.5, 16),
        0xfde68a,
        [1, 1, 1],
        [side * 0.48, 1.08, 0],
      );
      horn.rotation.z = side * -0.25;
    } else {
      const ear = shape(
        new THREE.ConeGeometry(0.24, species === "fox" ? 0.65 : 0.45, 24),
        color,
        [1, 1, 0.7],
        [side * 0.51, species === "owl" ? 0.75 : 1, 0],
      );
      ear.rotation.z = side * -0.25;
      if (species !== "owl")
        ball(0xffedd5, [0.1, 0.17, 0.035], [side * 0.52, 1, 0.15]);
    }
    if (species === "owl")
      ball(0xeef2ff, [0.3, 0.34, 0.1], [side * 0.32, faceY, 0.56]);
    ball(0xfb7185, [0.12, 0.06, 0.035], [side * 0.52, faceY - 0.24, 0.57]);
  }
  if (["cat", "fox", "dragon"].includes(species)) {
    const tail = ball(
      color,
      [0.24, species === "fox" ? 0.67 : 0.44, 0.24],
      [0.65, -0.23, -0.32],
    );
    tail.rotation.z = -0.7;
    if (species === "fox")
      ball(0xfff7ed, [0.22, 0.26, 0.22], [0.97, 0.19, -0.32]);
  }
  if (species === "rabbit")
    ball(0xffffff, [0.23, 0.23, 0.23], [0.5, -0.45, -0.4]);
  const wings = [-1, 1].map((side) => {
    const wing = ball(
      species === "dragon" ? 0x059669 : color,
      species === "dragon" ? [0.18, 0.55, 0.38] : [0.16, 0.37, 0.22],
      [side * (species === "owl" ? 0.77 : 0.65), -0.12, 0],
    );
    wing.rotation.z = side * 0.2;
    return wing;
  });
  const pupils = [-1, 1].map((side) => {
    const group = new THREE.Group();
    group.position.set(side * 0.29, faceY, 0.65);
    root.add(group);
    ball(0x1e1b4b, [0.12, 0.17, 0.07], [0, 0, 0], group);
    ball(0xffffff, [0.04, 0.05, 0.025], [-0.035, 0.055, 0.065], group);
    return group;
  });
  if (species === "owl") ball(0xfbbf24, [0.1, 0.15, 0.15], [0, 0.02, 0.66]);
  else {
    ball(0xfff7ed, [species === "fox" ? 0.4 : 0.3, 0.22, 0.19], [0, 0.23, 0.6]);
    ball(0x312e81, [0.09, 0.06, 0.06], [0, 0.32, 0.79]);
  }
  if (stage >= 1) {
    ball(0x38bdf8, [0.65, 0.08, 0.54], [0, -0.08, 0]);
    ball(0x38bdf8, [0.12, 0.3, 0.07], [0.29, -0.33, 0.54]);
  }
  if (stage >= 2) {
    for (const side of [-1, 1])
      shape(
        new THREE.TorusGeometry(0.24, 0.022, 8, 32),
        0x312e81,
        [1, 1, 1],
        [side * 0.29, faceY, 0.75],
      );
    ball(0x312e81, [0.07, 0.023, 0.025], [0, faceY + 0.03, 0.77]);
  }
  if (stage >= 3) {
    const top = species === "rabbit" ? 1.75 : 1.17;
    shape(
      new THREE.BoxGeometry(1.1, 0.09, 0.8),
      0x1e1b4b,
      [1, 1, 1],
      [0, top, 0],
    );
    ball(0xfbbf24, [0.035, 0.22, 0.035], [0.52, top - 0.2, 0.25]);
  }
  return {
    root,
    pupils,
    wings,
    faceY,
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
