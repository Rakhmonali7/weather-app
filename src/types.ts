export type HourlyWeather = { time: string; temperature: number; };
export type WeatherResponse = { city: string; latitude: number; longitude: number; hours: HourlyWeather[]; source: 'api'|'cache'; };