const coordinateScale = 100000;
const districtTileSize = coordinateScale / 4;

function ringContains(ring, x, y) {
  let previousX = ring[0];
  let previousY = ring[1];
  let inside = false;
  // Rings are closed. The first pair is absolute and the remaining pairs are deltas.
  for (let i = 2; i < ring.length; i += 2) {
    const nextX = previousX + ring[i];
    const nextY = previousY + ring[i + 1];
    if ((previousY > y) !== (nextY > y)) {
      const crossing = previousX + (nextX - previousX) * (y - previousY) / (nextY - previousY);
      if (x < crossing) inside = !inside;
    }
    previousX = nextX;
    previousY = nextY;
  }
  return inside;
}

async function findDistrict(latitude, longitude) {
  if (latitude < 32 || latitude > 39 || longitude < 124 || longitude > 133) return null;
  const x = Math.round(longitude * coordinateScale);
  const y = Math.round(latitude * coordinateScale);
  const tile = Math.floor(x / districtTileSize) + "-" + Math.floor(y / districtTileSize);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch("./districts-202610/" + tile + ".json", {signal: controller.signal});
    if (!response.ok) return null;
    const polygons = await response.json();
    for (const [name, west, south, east, north, [outer, ...holes]] of polygons) {
      if (x < west || x > east || y < south || y > north) continue;
      if (ringContains(outer, x, y) && !holes.some((hole) => ringContains(hole, x, y))) return name;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

