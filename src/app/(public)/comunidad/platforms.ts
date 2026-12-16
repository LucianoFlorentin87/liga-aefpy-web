const groups = [["PlayStation", "Xbox", "PC"], ["Android", "iOS"]];
export const platforms = groups.flat();

export function compatible(platform: string) {
  return groups.find(group => group.includes(platform)) ?? [];
}

export function canPlay(platform: string, devices: string[]) {
  return compatible(platform).some(device => devices.includes(device));
}

export function poolLabel(platform: string) {
  return compatible(platform).includes("PC") ? "Consolas y PC" : "Móvil";
}
