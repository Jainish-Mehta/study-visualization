export const LOCATIONS = [
  // --- ASIA (High Density) ---
  { name: "New Delhi", lat: 28.61, lon: 77.20 }, { name: "Mumbai", lat: 19.07, lon: 72.87 },
  { name: "Beijing", lat: 39.90, lon: 116.40 }, { name: "Tokyo", lat: 35.67, lon: 139.65 },
  { name: "Seoul", lat: 37.56, lon: 126.97 }, { name: "Bangkok", lat: 13.75, lon: 100.50 },
  { name: "Jakarta", lat: -6.20, lon: 106.84 }, { name: "Manila", lat: 14.59, lon: 120.98 },
  { name: "Dhaka", lat: 23.81, lon: 90.41 }, { name: "Hanoi", lat: 21.02, lon: 105.83 },

  // --- MIDDLE EAST & AFRICA ---
  { name: "Dubai", lat: 25.20, lon: 55.27 }, { name: "Riyadh", lat: 24.71, lon: 46.67 },
  { name: "Tehran", lat: 35.68, lon: 51.38 }, { name: "Cairo", lat: 30.04, lon: 31.23 },
  { name: "Lagos", lat: 6.52, lon: 3.37 }, { name: "Johannesburg", lat: -26.20, lon: 28.04 },
  { name: "Nairobi", lat: -1.29, lon: 36.82 }, { name: "Casablanca", lat: 33.57, lon: -7.58 },

  // --- EUROPE ---
  { name: "London", lat: 51.50, lon: -0.12 }, { name: "Paris", lat: 48.85, lon: 2.35 },
  { name: "Berlin", lat: 52.52, lon: 13.40 }, { name: "Rome", lat: 41.90, lon: 12.49 },
  { name: "Madrid", lat: 40.41, lon: -3.70 }, { name: "Moscow", lat: 55.75, lon: 37.61 },
  { name: "Istanbul", lat: 41.00, lon: 28.97 }, { name: "Warsaw", lat: 52.22, lon: 21.01 },

  // --- NORTH AMERICA ---
  { name: "New York", lat: 40.71, lon: -74.00 }, { name: "Los Angeles", lat: 34.05, lon: -118.24 },
  { name: "Chicago", lat: 41.87, lon: -87.62 }, { name: "Toronto", lat: 43.65, lon: -79.38 },
  { name: "Mexico City", lat: 19.43, lon: -99.13 }, { name: "Vancouver", lat: 49.28, lon: -123.12 },

  // --- SOUTH AMERICA ---
  { name: "Sao Paulo", lat: -23.55, lon: -46.63 }, { name: "Buenos Aires", lat: -34.60, lon: -58.38 },
  { name: "Bogota", lat: 4.71, lon: -74.07 }, { name: "Lima", lat: -12.04, lon: -77.04 },
  { name: "Santiago", lat: -33.44, lon: -70.66 },

  // --- OCEANIA ---
  { name: "Sydney", lat: -33.86, lon: 151.20 }, { name: "Melbourne", lat: -37.81, lon: 144.96 },
  { name: "Auckland", lat: -36.84, lon: 174.76 }
];


// ... (Keep your LOCATIONS array from the previous step)

export async function getAQIData() {
  const lats = LOCATIONS.map(l => l.lat).join(',');
  const lons = LOCATIONS.map(l => l.lon).join(',');
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=us_aqi`;
  
  try {
    const response = await fetch(url);
    const res = await response.json();
    const dataArray = Array.isArray(res) ? res : [res];

    return dataArray.map((item: any, index: number) => ({
      ...LOCATIONS[index],
      aqi: item?.current?.us_aqi ?? 0 
    }));
  } catch (e) {
    console.error("AQI Fetch Error", e);
    return [];
  }
}