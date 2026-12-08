import openmeteo from "openmeteo";

const API_URL = "https://api.open-meteo.com/v1/forecast";
const CURRENT_VARIABLES = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "precipitation",
  "rain",
  "showers",
  "snowfall",
  "weather_code",
  "cloud_cover",
  "wind_speed_10m",
  "wind_direction_10m",
];
const DAILY_VARIABLES = [
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_probability_max",
  "precipitation_sum",
];

export type WeatherResponse = {
  location: {
    latitude: number;
    longitude: number;
    utcOffsetSeconds: number;
    elevation: number;
  };
  current: {
    time: Date;
    temperature: number;
    apparentTemperature: number;
    relativeHumidity: number;
    precipitation: number;
    rain: number;
    showers: number;
    snow: number;
    weatherCode: WeatherCode;
    cloudCover: number;
    windSpeed: number;
    windDirection: number;
  };
  daily: {
    time: Date[];
    temperatureMax: number[];
    temperatureMin: number[];
    precipitationProbabilityMax: number[];
    precipitationSum: number[];
  };
};

type WeatherCode =
  | 0
  | 1
  | 2
  | 3
  | 45
  | 48
  | 51
  | 53
  | 55
  | 56
  | 57
  | 61
  | 63
  | 65
  | 66
  | 67
  | 71
  | 73
  | 75
  | 77
  | 80
  | 81
  | 82
  | 85
  | 86
  | 95
  | 96
  | 99;

export function formatWeatherCode(code: WeatherCode): string {
  switch (code) {
    case 0:
      return "Clear Sky";
    case 1:
      return "Mainly Clear";
    case 2:
      return "Partly Cloudy";
    case 3:
      return "Overcast";
    case 45:
      return "Fog";
    case 48:
      return "Depositing Rime Fog";
    case 51:
      return "Light Drizzle";
    case 53:
      return "Moderate Drizzle";
    case 55:
      return "Dense Drizzle";
    case 56:
      return "Light Freezing Drizzle";
    case 57:
      return "Dense Freezing Drizzle";
    case 61:
      return "Light Rain";
    case 63:
      return "Moderate Rain";
    case 65:
      return "Heavy Rain";
    case 66:
      return "Light Freezing Rain";
    case 67:
      return "Heavy Freezing Rain";
    case 71:
      return "Light Snow Fall";
    case 73:
      return "Moderate Snow Fall";
    case 75:
      return "Heavy Snow Fall";
    case 77:
      return "Snow Grains";
    case 80:
      return "Light Rain Showers";
    case 81:
      return "Moderate Rain Showers";
    case 82:
      return "Violent Rain Showers";
    case 85:
      return "Light Snow Showers";
    case 86:
      return "Heavy Snow Showers";
    case 95:
      return "Moderate Thunderstorm";
    case 96:
      return "Thunderstorm With Hail";
    case 99:
      return "Severe Thunderstorm";
  }
}

export async function getWeather(
  lat: number,
  lon: number,
): Promise<WeatherResponse> {
  const raw = await openmeteo.fetchWeatherApi(API_URL, {
    latitude: lat,
    longitude: lon,
    models: "best_match",
    timezone: "auto",
    current: CURRENT_VARIABLES,
    daily: DAILY_VARIABLES,
  });
  const res = raw[0]!;
  const current = res.current()!;
  const daily = res.daily()!;
  const utcOffsetSeconds = res.utcOffsetSeconds();
  return {
    location: {
      latitude: res.latitude(),
      longitude: res.longitude(),
      utcOffsetSeconds: res.utcOffsetSeconds(),
      elevation: res.elevation(),
    },
    current: {
      time: new Date((Number(current.time()) + utcOffsetSeconds) * 1000),
      temperature: current.variables(0)!.value(),
      apparentTemperature: current.variables(1)!.value(),
      relativeHumidity: current.variables(2)!.value(),
      precipitation: current.variables(3)!.value(),
      rain: current.variables(4)!.value(),
      showers: current.variables(5)!.value(),
      snow: current.variables(6)!.value(),
      weatherCode: current.variables(7)!.value() as WeatherCode,
      cloudCover: current.variables(8)!.value(),
      windSpeed: current.variables(9)!.value(),
      windDirection: current.variables(10)!.value(),
    },
    daily: {
      time: Array.from(
        {
          length:
            (Number(daily.timeEnd()) - Number(daily.time())) / daily.interval(),
        },
        (_, i) =>
          new Date(
            (Number(daily.time()) + i * daily.interval() + utcOffsetSeconds) *
              1000,
          ),
      ),
      temperatureMax: Array.from(daily.variables(0)!.valuesArray() ?? []),
      temperatureMin: Array.from(daily.variables(1)!.valuesArray() ?? []),
      precipitationProbabilityMax: Array.from(
        daily.variables(2)!.valuesArray() ?? [],
      ),
      precipitationSum: Array.from(daily.variables(3)!.valuesArray() ?? []),
    },
  };
}
