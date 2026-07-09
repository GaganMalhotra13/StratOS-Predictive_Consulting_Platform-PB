// Lazy loads world GeoJSON from CDN
// Cached after first load — never fetches twice in same session

let cachedFeatures = null;

export const loadGeoFeatures = async () => {
  if (cachedFeatures) return cachedFeatures;

  try {
    const res = await fetch(
      "https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson"
    );
    const data = await res.json();
    cachedFeatures = data;
    return data;
  } catch (err) {
    console.error("Failed to load geo features:", err);
    return { type: "FeatureCollection", features: [] };
  }
};

export const getGeoFeatures = () =>
  cachedFeatures || { type: "FeatureCollection", features: [] };