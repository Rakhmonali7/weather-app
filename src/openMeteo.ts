export async function geocodeCity(city:string):Promise<{latitude:number;longitude:number;name:string}|null>{
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}`;
  const res = await fetch(url);
  if(!res.ok) throw new Error(`Geocoding failed: ${res.status}`);
  const data = await res.json();
  const first = data.results?.[0];
  if(!first) return null;
  return { latitude:first.latitude, longitude:first.longitude, name:first.name };
}
export async function getHourlyTemperature(lat:number, lon:number):Promise<{time:string[];temperature_2m:number[]}>{
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m`;
  const res = await fetch(url);
  if(!res.ok) throw new Error(`Forecast failed: ${res.status}`);
  const data = await res.json();
  return { time:data.hourly?.time??[], temperature_2m:data.hourly?.temperature_2m??[] };
}
