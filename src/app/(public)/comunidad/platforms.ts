export const platforms = ["PlayStation", "Xbox", "PC"];

export function supportedDevices(devices: string[]) {
  return platforms.filter(device => devices.includes(device));
}

export function compatible(platform: string) {
  return platforms.includes(platform) ? platforms : [];
}

export function canPlay(platform: string, devices: string[]) {
  return compatible(platform).some(device => devices.includes(device));
}

export function poolLabel(platform: string) {
  return platforms.includes(platform) ? "Consolas y PC" : "Fuera de Comunidad";
}
