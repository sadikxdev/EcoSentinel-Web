
import { readFileSync } from "node:fs";

const AIR_API =
  "https://air-quality-api.open-meteo.com/v1/air-quality";

const WEATHER_API =
  "https://api.open-meteo.com/v1/forecast";

// Load recommendation JSON files
const airDo = JSON.parse(
  readFileSync(new URL("../Data/AirDo.json", import.meta.url), "utf8")
);

const airDont = JSON.parse(
  readFileSync(new URL("../Data/AirDont.json", import.meta.url), "utf8")
);

// Pollutant weights
const pollutants = [
  { key: "us_aqi_pm2_5", name: "PM2.5", weight: 25 },
  { key: "us_aqi_pm10", name: "PM10", weight: 20 },
  { key: "us_aqi_ozone", name: "Ozone", weight: 20 },
  {
    key: "us_aqi_nitrogen_dioxide",
    name: "Nitrogen Dioxide",
    weight: 15,
  },
  {
    key: "us_aqi_sulphur_dioxide",
    name: "Sulphur Dioxide",
    weight: 10,
  },
  {
    key: "us_aqi_carbon_monoxide",
    name: "Carbon Monoxide",
    weight: 10,
  },
];

const validNumber = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value)) &&
  Number(value) >= 0;


// Determine the latest hourly reading at or before current time
const getHourlyIndex = (hourly, currentTime) => {
  if (
    !Array.isArray(hourly?.time) ||
    !hourly.time.length ||
    !currentTime
  ) {
    return -1;
  }

  const currentTimestamp = new Date(currentTime).getTime();

  if (!Number.isFinite(currentTimestamp)) {
    return -1;
  }

  let selectedIndex = -1;
  let smallestDifference = Infinity;

  hourly.time.forEach((time, index) => {
    const timestamp = new Date(time).getTime();

    if (!Number.isFinite(timestamp)) return;

    const difference = currentTimestamp - timestamp;

    // Only use readings at or before current time
    if (difference >= 0 && difference < smallestDifference) {
      smallestDifference = difference;
      selectedIndex = index;
    }
  });

  // Reject an hourly reading older than 90 minutes
  if (smallestDifference > 90 * 60 * 1000) {
    return -1;
  }

  return selectedIndex;
};


// Calculate EcoSentinel Air Quality Score
const calculateAirScore = (airData) => {
  const available = pollutants
    .map((pollutant) => ({
      ...pollutant,
      value: airData[pollutant.key],
    }))
    .filter((item) => validNumber(item.value));

  const availableNames = available.map((item) => item.name);

  const missingNames = pollutants
    .filter((item) => !availableNames.includes(item.name))
    .map((item) => item.name);

  const hasParticulateData = available.some(
    (item) =>
      item.key === "us_aqi_pm2_5" ||
      item.key === "us_aqi_pm10"
  );

  // Insufficient data protection
  if (available.length < 3 || !hasParticulateData) {
    return {
      score: null,
      status: "INSUFFICIENT DATA",
      availablePollutants: availableNames,
      missingPollutants: missingNames,
      reason:
        "At least three valid pollutant indices, including PM2.5 or PM10, are required.",
    };
  }

  // Limit each pollutant index to the scoring scale
  const values = available.map((item) => ({
    ...item,
    value: Math.min(Number(item.value), 500),
  }));

  const totalWeight = values.reduce(
    (sum, item) => sum + item.weight,
    0
  );

  // Weighted average
  const weightedAverage = values.reduce(
    (sum, item) => sum + item.value * item.weight,
    0
  ) / totalWeight;

  // Dominant pollutant
  const dominantAQI = Math.max(
    ...values.map((item) => item.value)
  );

  // Combined pollution severity
  const severity =
    dominantAQI * 0.65 +
    weightedAverage * 0.35;

  // Convert severity into EcoSentinel score
  const score = Math.max(
    1,
    Math.min(
      100,
      Math.round(100 - (99 * severity) / 500)
    )
  );

  let status;

  if (score >= 81) status = "GOOD";
  else if (score >= 61) status = "MODERATE";
  else if (score >= 41) status = "POOR";
  else if (score >= 21) status = "VERY POOR";
  else status = "SEVERE";

  return {
    score,
    status,
    availablePollutants: availableNames,
    missingPollutants: missingNames,
    dominantAQI,
    weightedAverage: Number(weightedAverage.toFixed(2)),
    severity: Number(severity.toFixed(2)),
  };
};


// Get recommendations matching the score
const getRecommendations = (score) => {
  if (!validNumber(score)) {
    return {
      summary:
        "Insufficient air-quality data. Recommendations cannot be determined reliably.",
      do: [],
      avoid: [],
    };
  }

  const matchingDo = airDo.filter(
    (item) => score >= item.min && score <= item.max
  );

  const matchingDont = airDont.filter(
    (item) => score >= item.min && score <= item.max
  );

  const summaries = {
    GOOD:
      "Air quality is good. Enjoy normal outdoor activities.",
    MODERATE:
      "Air quality is generally acceptable. Sensitive individuals should remain cautious.",
    POOR:
      "Air pollution is elevated. Reduce prolonged outdoor exposure.",
    "VERY POOR":
      "Air quality is very poor. Reduce outdoor exposure and take precautions.",
    SEVERE:
      "Air quality is severely polluted. Everyone should reduce exposure.",
  };

  return {
    summary: summaries[
      score >= 81
        ? "GOOD"
        : score >= 61
          ? "MODERATE"
          : score >= 41
            ? "POOR"
            : score >= 21
              ? "VERY POOR"
              : "SEVERE"
    ],
    do: matchingDo.map((item) => item.recommendation),
    avoid: matchingDont.map((item) => item.recommendation),
  };
};


// Main API service
export const fetchAirQuality = async (latitude, longitude) => {
  const lat = Number(latitude);
  const lon = Number(longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    throw new Error("Invalid latitude or longitude");
  }

  const currentFields = [
    "pm2_5",
    "pm10",
    "carbon_monoxide",
    "nitrogen_dioxide",
    "sulphur_dioxide",
    "ozone",
    "european_aqi",
    "us_aqi",
    "uv_index",
    "ammonia",
    "aerosol_optical_depth",
    "dust",
  ];

  const hourlyFields = pollutants
    .map((item) => item.key)
    .join(",");

  const airParams = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: currentFields.join(","),
    hourly: hourlyFields,
    timezone: "auto",
    past_hours: "2",
    forecast_hours: "3",
  });

  const weatherParams = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current:
      "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
    timezone: "auto",
  });

  const [airResponse, weatherResponse] = await Promise.all([
    fetch(`${AIR_API}?${airParams}`),
    fetch(`${WEATHER_API}?${weatherParams}`),
  ]);

  if (!airResponse.ok || !weatherResponse.ok) {
    throw new Error("Failed to fetch environmental data");
  }

  const [airResult, weatherResult] = await Promise.all([
    airResponse.json(),
    weatherResponse.json(),
  ]);

  if (airResult.error || weatherResult.error) {
    throw new Error("Invalid response from environmental API");
  }

  const currentAir = airResult.current || {};
  const hourlyAir = airResult.hourly || {};

  const hourlyIndex = getHourlyIndex(
    hourlyAir,
    currentAir.time
  );

  // Extract pollutant-specific AQI values
  const pollutantAQI = {};

  pollutants.forEach((item) => {
    pollutantAQI[item.key] =
      hourlyIndex >= 0
        ? hourlyAir[item.key]?.[hourlyIndex] ?? null
        : null;
  });

  // Merge current concentrations and hourly AQI indices
  const air = {
    ...currentAir,
    ...pollutantAQI,
  };

  // Calculate score
  const scoreResult = calculateAirScore(pollutantAQI);

  // Generate recommendations
  const recommendations = getRecommendations(
    scoreResult.score
  );

  return {
    air,
    weather: weatherResult.current || {},
    score: scoreResult.score,
    status: scoreResult.status,
    scoreDetails: scoreResult,
    recommendations,
  };
};
