import { useEffect, useMemo, useState } from "react";
import locations from "../Data/Air.json";
import { getAirQuality } from "../api/airApi";
import "../css/air.css";

const airFields = [
  {
    label: "PM2.5",
    key: "pm2_5",
    unit: "µg/m³",
    aqiKey: "us_aqi_pm2_5",
    description:
      "Very fine particles that can travel deep into the lungs and may enter the bloodstream.",
    concern:
      "Higher exposure is associated with breathing and cardiovascular problems. Children, older adults and people with heart or lung conditions may be more sensitive.",
    action:
      "Reduce time near traffic, smoke and other particle sources when levels are elevated.",
  },
  {
    label: "PM10",
    key: "pm10",
    unit: "µg/m³",
    aqiKey: "us_aqi_pm10",
    description:
      "Inhalable particles such as dust, pollen and some combustion particles.",
    concern:
      "Elevated levels can irritate the airways and worsen asthma or other respiratory symptoms.",
    action:
      "Avoid dusty areas and strenuous outdoor activity when particle pollution is high.",
  },
  {
    label: "Ozone",
    key: "ozone",
    unit: "µg/m³",
    aqiKey: "us_aqi_o3",
    description:
      "Ground-level ozone is a pollutant formed when sunlight reacts with other pollutants.",
    concern:
      "Ozone can irritate the lungs, cause coughing or throat irritation, and worsen asthma.",
    action:
      "Reduce prolonged or strenuous outdoor activity when ozone levels are elevated.",
  },
  {
    label: "Nitrogen Dioxide",
    key: "nitrogen_dioxide",
    unit: "µg/m³",
    aqiKey: "us_aqi_no2",
    description:
      "A gas commonly produced by traffic, fuel burning and other combustion sources.",
    concern:
      "It can irritate airways and may worsen asthma and other respiratory conditions.",
    action:
      "Limit exposure close to busy roads and vehicle exhaust when levels are elevated.",
  },
  {
    label: "Sulphur Dioxide",
    key: "sulphur_dioxide",
    unit: "µg/m³",
    aqiKey: "us_aqi_so2",
    description:
      "A gas released mainly when fuels containing sulphur are burned.",
    concern:
      "It can cause breathing difficulty and may trigger symptoms in people with asthma.",
    action:
      "Avoid areas with strong industrial or fuel-burning emissions when levels are elevated.",
  },
  {
    label: "Carbon Monoxide",
    key: "carbon_monoxide",
    unit: "µg/m³",
    aqiKey: "us_aqi_co",
    description:
      "A colourless, odourless gas produced by incomplete combustion.",
    concern:
      "High concentrations can reduce oxygen delivery in the body. Outdoor readings do not replace an indoor carbon-monoxide alarm.",
    action:
      "Maintain working carbon-monoxide alarms and never run fuel-burning engines indoors.",
  },
  {
    label: "Dust",
    key: "dust",
    unit: "µg/m³",
    description:
      "A modelled estimate of airborne mineral dust in the atmosphere.",
    concern:
      "Dust can irritate the nose and lungs and may aggravate existing respiratory conditions.",
    action:
      "During dusty conditions, keep windows closed where practical and consider a well-fitted particulate respirator outdoors.",
  },
  {
    label: "Aerosol Optical Depth",
    key: "aerosol_optical_depth",
    unit: "",
    description:
      "An atmospheric measure of how much airborne aerosol reduces light passing through the air column.",
    concern:
      "It is an atmospheric indicator, not a direct measurement of the concentration you breathe at ground level.",
    action:
      "Use pollutant readings and the air-quality index for personal exposure decisions rather than this value alone.",
  },
  {
    label: "UV Index",
    key: "uv_index",
    unit: "",
    description:
      "A measure of the strength of ultraviolet radiation from the sun, not an air pollutant.",
    concern: "High UV exposure can cause skin and eye damage.",
    action:
      "When the UV index is 3 or higher, use shade, protective clothing, sunglasses and broad-spectrum sunscreen.",
  },
  {
    label: "European AQI",
    key: "european_aqi",
    unit: "",
    description:
      "European Air Quality Index representing overall air pollution.",
    concern: "Higher index values indicate increasingly poor air quality.",
    action: "Follow the overall air-quality recommendations shown below.",
  },
  {
    label: "US AQI",
    key: "us_aqi",
    unit: "",
    description:
      "United States Air Quality Index representing overall air pollution.",
    concern: "Higher index values indicate greater potential health concerns.",
    action: "Follow the overall air-quality recommendations shown below.",
  },
];

const weatherFields = [
  ["Temperature", "temperature_2m", "°C"],
  ["Humidity", "relative_humidity_2m", "%"],
  ["Precipitation", "precipitation", "mm"],
  ["Wind Speed", "wind_speed_10m", "km/h"],
];

const usAqiBands = [
  {
    max: 50,
    label: "GOOD",
    description:
      "Air quality is satisfactory and air pollution poses little or no risk.",
  },
  {
    max: 100,
    label: "MODERATE",
    description:
      "Air quality is acceptable. Unusually sensitive people may experience some effects.",
  },
  {
    max: 150,
    label: "UNHEALTHY FOR SENSITIVE GROUPS",
    description:
      "Sensitive groups may experience health effects. The general public is less likely to be affected.",
  },
  {
    max: 200,
    label: "UNHEALTHY",
    description:
      "Some members of the public may experience health effects. Sensitive groups may experience more serious effects.",
  },
  {
    max: 300,
    label: "VERY UNHEALTHY",
    description:
      "Health alert: the risk of health effects is increased for everyone.",
  },
  {
    max: Infinity,
    label: "HAZARDOUS",
    description:
      "Health warning: everyone may experience more serious health effects.",
  },
];

const europeanAqiBands = [
  { max: 20, label: "GOOD", description: "Air quality is good." },
  {
    max: 40,
    label: "FAIR",
    description: "Air quality is generally acceptable.",
  },
  {
    max: 60,
    label: "MODERATE",
    description: "Air pollution may affect sensitive people.",
  },
  {
    max: 80,
    label: "POOR",
    description: "Air pollution may cause health effects.",
  },
  {
    max: 100,
    label: "VERY POOR",
    description: "Health effects may become more widespread.",
  },
  {
    max: Infinity,
    label: "EXTREMELY POOR",
    description: "Air quality is extremely poor. Reduce exposure.",
  },
];

const cpcbPollutantBands = {
  pm2_5: [
    { max: 30, label: "GOOD", rank: 0 },
    { max: 60, label: "SATISFACTORY", rank: 1 },
    { max: 90, label: "MODERATE", rank: 2 },
    { max: 120, label: "POOR", rank: 3 },
    { max: 250, label: "VERY POOR", rank: 4 },
    { max: Infinity, label: "SEVERE", rank: 5 },
  ],
  pm10: [
    { max: 50, label: "GOOD", rank: 0 },
    { max: 100, label: "SATISFACTORY", rank: 1 },
    { max: 250, label: "MODERATE", rank: 2 },
    { max: 350, label: "POOR", rank: 3 },
    { max: 430, label: "VERY POOR", rank: 4 },
    { max: Infinity, label: "SEVERE", rank: 5 },
  ],
  nitrogen_dioxide: [
    { max: 40, label: "GOOD", rank: 0 },
    { max: 80, label: "SATISFACTORY", rank: 1 },
    { max: 180, label: "MODERATE", rank: 2 },
    { max: 280, label: "POOR", rank: 3 },
    { max: 400, label: "VERY POOR", rank: 4 },
    { max: Infinity, label: "SEVERE", rank: 5 },
  ],
  sulphur_dioxide: [
    { max: 40, label: "GOOD", rank: 0 },
    { max: 80, label: "SATISFACTORY", rank: 1 },
    { max: 380, label: "MODERATE", rank: 2 },
    { max: 800, label: "POOR", rank: 3 },
    { max: 1600, label: "VERY POOR", rank: 4 },
    { max: Infinity, label: "SEVERE", rank: 5 },
  ],
  ozone: [
    { max: 50, label: "GOOD", rank: 0 },
    { max: 100, label: "SATISFACTORY", rank: 1 },
    { max: 168, label: "MODERATE", rank: 2 },
    { max: 208, label: "POOR", rank: 3 },
    { max: 748, label: "VERY POOR", rank: 4 },
    { max: Infinity, label: "SEVERE", rank: 5 },
  ],
  carbon_monoxide: [
    { max: 1, label: "GOOD", rank: 0 },
    { max: 2, label: "SATISFACTORY", rank: 1 },
    { max: 10, label: "MODERATE", rank: 2 },
    { max: 17, label: "POOR", rank: 3 },
    { max: 34, label: "VERY POOR", rank: 4 },
    { max: Infinity, label: "SEVERE", rank: 5 },
  ],
};

const levelClass = (label = "") =>
  label.toLowerCase().replaceAll(" ", "-").replaceAll("/", "-");

const validNumber = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));

const getOpenMeteoTimestamp = (data) => {
  const value = data?.time ?? data?.current?.time;

  if (!value) return null;

  const timestamp = new Date(value);

  return Number.isNaN(timestamp.getTime()) ? null : timestamp;
};

const isFreshReading = (data) => {
  const timestamp = getOpenMeteoTimestamp(data);

  if (!timestamp) return true;

  const ageHours = (Date.now() - timestamp.getTime()) / 36e5;

  return ageHours <= 6 && ageHours >= -1;
};

const classifyUsAqi = (value) => {
  if (!validNumber(value) || Number(value) < 0) return null;

  return usAqiBands.find((band) => Number(value) <= band.max);
};

const classifyEuropeanAqi = (value) => {
  if (!validNumber(value) || Number(value) < 0) return null;

  return europeanAqiBands.find((band) => Number(value) <= band.max);
};

const classifyParameter = (field, value, subIndex) => {
  if (!validNumber(value)) {
    if (validNumber(subIndex)) {
      return classifyUsAqi(subIndex);
    }

    return null;
  }

  const number = Number(value);

  if (field.key === "uv_index") {
    if (number <= 2) return { label: "GOOD" };
    if (number <= 5) return { label: "MODERATE" };
    if (number <= 7) return { label: "HIGH" };
    if (number <= 10) return { label: "VERY HIGH" };

    return { label: "EXTREME" };
  }

  if (field.key === "european_aqi") {
    return classifyEuropeanAqi(number);
  }

  if (field.key === "us_aqi") {
    return classifyUsAqi(number);
  }

  const bands = cpcbPollutantBands[field.key];

  if (bands) {
    const concentration =
      field.key === "carbon_monoxide" ? number / 1000 : number;

    const status = bands.find((band) => concentration <= band.max);

    return status ? { ...status, standard: "CPCB indicative" } : null;
  }

  if (validNumber(subIndex)) {
    return classifyUsAqi(subIndex);
  }

  return null;
};

const getOverallAssessment = (airData) => {
  if (!airData) {
    return {
      label: "INSUFFICIENT DATA",
      reason: "Air-quality readings are not available.",
    };
  }

  if (!isFreshReading(airData)) {
    return {
      label: "INSUFFICIENT DATA",
      reason:
        "The available air-quality reading is too old or has an invalid timestamp.",
    };
  }

  const usAssessment = classifyUsAqi(airData.us_aqi);

  if (usAssessment) {
    return {
      ...usAssessment,
      indexName: "US AQI",
      indexValue: Number(airData.us_aqi),
    };
  }

  const europeanAssessment = classifyEuropeanAqi(airData.european_aqi);

  if (europeanAssessment) {
    return {
      ...europeanAssessment,
      indexName: "European AQI",
      indexValue: Number(airData.european_aqi),
    };
  }

  return {
    label: "INSUFFICIENT DATA",
    reason:
      "A valid overall air-quality index is unavailable, so the overall condition cannot be assessed reliably.",
  };
};

const recommendationsFor = (label) => {
  switch (label) {
    case "SATISFACTORY":
      return {
        summary:
          "Air quality is satisfactory. Most people can continue their normal activities.",
        do: [
          "Continue normal outdoor activities.",
          "Monitor air quality if you spend long periods outdoors.",
        ],
        avoid: [
          "Avoid unnecessary exposure to smoke, dust and vehicle exhaust.",
        ],
      };

    case "POOR":
      return {
        summary:
          "Air pollution is elevated. Sensitive people should reduce prolonged outdoor exposure.",
        do: [
          "Reduce prolonged outdoor exercise.",
          "Choose routes away from heavy traffic.",
          "Keep indoor spaces ventilated when outdoor air is cleaner.",
        ],
        avoid: [
          "Avoid strenuous outdoor activity.",
          "Avoid areas with smoke, dust and heavy vehicle emissions.",
        ],
      };

    case "VERY POOR":
      return {
        summary:
          "Air quality is very poor. Reduce outdoor exposure, particularly for sensitive groups.",
        do: [
          "Prefer indoor activities in a cleaner-air environment.",
          "Use a suitable HEPA air purifier if available.",
          "Consider a well-fitted N95 or FFP2 respirator for particle pollution when outdoors.",
        ],
        avoid: [
          "Avoid outdoor exercise.",
          "Avoid smoke, dust and heavily polluted locations.",
        ],
      };

    case "SEVERE":
      return {
        summary:
          "Air pollution is severe. Everyone should take steps to reduce exposure.",
        do: [
          "Stay indoors in a cleaner-air environment where possible.",
          "Keep windows closed when outdoor air is polluted.",
          "Use an appropriate indoor air purifier if available.",
          "Follow local public-health advisories.",
        ],
        avoid: [
          "Avoid outdoor physical exertion.",
          "Avoid smoke, dust and heavily polluted areas.",
        ],
      };

    case "UNHEALTHY FOR SENSITIVE GROUPS":
      return {
        summary:
          "Sensitive groups may be affected. Consider reducing prolonged or strenuous outdoor activity.",
        do: [
          "Choose less busy routes and take breaks during outdoor exercise.",
          "Keep prescribed reliever medication accessible if you have asthma, as directed by your clinician.",
        ],
        avoid: [
          "Avoid strenuous exercise near traffic, construction dust or smoke.",
        ],
      };

    case "UNHEALTHY":
      return {
        summary:
          "Reduce outdoor exposure, especially if you are sensitive to air pollution.",
        do: [
          "Move exercise indoors or reschedule it for a time with better air quality.",
          "Keep doors and windows closed when outdoor pollution is high, if indoor air is cleaner.",
          "If available, use a correctly sized HEPA air cleaner indoors.",
        ],
        avoid: [
          "Avoid outdoor exertion and places with heavy traffic, smoke or dust.",
          "Do not rely on a cloth or surgical mask for fine-particle protection.",
        ],
      };

    case "VERY UNHEALTHY":
      return {
        summary:
          "Health risks are increased. Take stronger steps to reduce exposure.",
        do: [
          "Stay indoors in a cleaner-air room where possible.",
          "Reduce physical exertion.",
          "Use a well-fitted N95 or FFP2 respirator if you must be outdoors in particle pollution. It does not protect against gases.",
        ],
        avoid: ["Avoid outdoor exercise, smoke and high-traffic areas."],
      };

    case "HAZARDOUS":
      return {
        summary:
          "Air quality is hazardous. Everyone should reduce exposure and follow local public-health advice.",
        do: [
          "Stay indoors in a cleaner-air room.",
          "Keep windows and doors closed when outdoor air is polluted.",
          "Use an appropriate indoor air cleaner if available.",
          "Seek medical advice for breathing difficulty or worsening symptoms.",
        ],
        avoid: [
          "Avoid outdoor activities and physical exertion.",
          "Avoid smoke, dust and heavily polluted areas.",
        ],
      };

    default:
      return {
        summary:
          "There is not enough reliable information to assess the current air-quality condition.",
        do: [
          "Check again when a fresh air-quality reading is available.",
          "If you can see or smell smoke or feel unwell, reduce exposure and follow local health advice.",
        ],
        avoid: [
          "Do not treat missing readings as evidence that the air is clean.",
        ],
      };
  }
};

function Air() {
  const [location, setLocation] = useState(null);
  const [search, setSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [airData, setAirData] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selectedParameter, setSelectedParameter] = useState(null);

  const normalizedSearch = search.trim().toLowerCase();

  const filteredLocations = normalizedSearch
    ? locations
        .filter((item) => item.loc.toLowerCase().includes(normalizedSearch))
        .slice(0, 8)
    : [];

  useEffect(() => {
    if (!location) return undefined;

    let ignore = false;

    const fetchData = async () => {
      setLoading(true);
      setError("");
      setAirData(null);
      setWeatherData(null);
      setShowAll(false);
      setSelectedParameter(null);

      try {
        const result = await getAirQuality(location.lat, location.long);

        if (ignore) return;

        setAirData(result.air);
        setWeatherData(result.weather);
      } catch {
        if (ignore) return;

        setAirData(null);
        setWeatherData(null);
        setError(
          "Unable to load air-quality data. Check your connection and try again.",
        );
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchData();

    return () => {
      ignore = true;
    };
  }, [location]);

  const assessment = useMemo(() => getOverallAssessment(airData), [airData]);

  const recommendations = useMemo(
    () => recommendationsFor(assessment.label),
    [assessment.label],
  );

  const parameterStatuses = useMemo(
    () =>
      airFields.map((field) => {
        const value = airData?.[field.key];
        const subIndex = field.aqiKey ? airData?.[field.aqiKey] : null;

        return {
          ...field,
          value,
          subIndex,
          status: classifyParameter(field, value, subIndex),
        };
      }),
    [airData],
  );

  const mainDrivers = parameterStatuses.filter(
    (item) =>
      item.status &&
      ((validNumber(item.status.rank) && item.status.rank >= 2) ||
        (!validNumber(item.status.rank) &&
          validNumber(item.subIndex) &&
          Number(item.subIndex) > 50)),
  );

  const selectLocation = (item) => {
    const lat = Number(item.lat);
    const long = Number(item.long);

    if (!Number.isFinite(lat) || !Number.isFinite(long)) {
      setError("Invalid location coordinates.");
      return;
    }

    setLocation({
      name: item.loc,
      lat,
      long,
    });

    setSearch("");
    setShowSuggestions(false);
    setError("");
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const found = locations.find(
      (item) => item.loc.toLowerCase() === normalizedSearch,
    );

    if (!found) {
      setError("Please select a valid location from the suggestions.");
      return;
    }

    selectLocation(found);
  };

  const renderParameterCard = (item) => (
    <button
      type="button"
      className={`air-parameter-card ${
        item.status ? levelClass(item.status.label) : "unrated"
      } ${
        validNumber(item.subIndex) && Number(item.subIndex) > 100
          ? "driver"
          : ""
      }`}
      key={item.key}
      onClick={() => setSelectedParameter(item)}
      aria-label={`View information about ${item.label}`}
    >
      <span className="air-parameter-top">
        <span className="air-card-label">{item.label}</span>
        <span className="air-info-mark" aria-hidden="true">
          i
        </span>
      </span>

      <strong className="air-card-value">
        {validNumber(item.value)
          ? `${Number(item.value).toLocaleString(undefined, {
              maximumFractionDigits: 2,
            })}${item.unit ? ` ${item.unit}` : ""}`
          : "N/A"}
      </strong>

      <span className="air-card-status">
        {item.status
          ? item.status.standard
            ? `${item.status.label} · CPCB indicative`
            : item.key === "uv_index" ||
                item.key === "european_aqi" ||
                item.key === "us_aqi"
              ? item.status.label
              : `${item.status.label} · AQI ${item.subIndex}`
          : validNumber(item.value)
            ? "Reading available · No health category"
            : "Data unavailable"}
      </span>

      <span className="air-card-hint">Tap for health information</span>
    </button>
  );

  const timestamp = getOpenMeteoTimestamp(airData);

  const updatedAt = timestamp
    ? timestamp.toLocaleString()
    : "Timestamp not supplied";

  return (
    <main className="air-page">
      <section className="air-hero">
        <div className="air-hero-copy">
          <span className="air-eyebrow">ECOSENTINEL · PERSONAL HEALTH</span>

          <h1>Air Quality</h1>

          <p>
            Understand the air around you and take practical steps to protect
            your health.
          </p>
        </div>

        <div className="air-hero-decoration" aria-hidden="true" />
      </section>

      <section
        className="air-search-panel"
        aria-label="Choose monitoring location"
      >
        <form className="air-search-form" onSubmit={handleSearch}>
          <div className="air-search-wrapper">
            <input
              type="text"
              value={search}
              placeholder="Search city or location..."
              autoComplete="off"
              aria-label="Search air quality location"
              onChange={(event) => {
                setSearch(event.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
            />

            {showSuggestions && normalizedSearch && (
              <div className="air-suggestions">
                {filteredLocations.length ? (
                  filteredLocations.map((item, index) => (
                    <button
                      type="button"
                      className="air-suggestion"
                      key={`${item.loc}-${index}`}
                      onClick={() => selectLocation(item)}
                    >
                      {item.loc}
                    </button>
                  ))
                ) : (
                  <p className="air-no-results">No matching locations found</p>
                )}
              </div>
            )}
          </div>

          <button className="air-search-button" type="submit">
            Search Location
          </button>
        </form>
      </section>

      <section className="air-location">
        <div className="air-location-info">
          <span className="air-location-label">MONITORING LOCATION</span>

          <h2>{location?.name || "Select a location"}</h2>

          {location && (
            <p>
              Latitude {location.lat} · Longitude {location.long}
            </p>
          )}
        </div>

        {airData && (
          <div className="air-updated">
            <span>Last data timestamp</span>
            <strong>{updatedAt}</strong>
          </div>
        )}
      </section>

      {error && (
        <div className="air-message error" role="alert">
          {error}
        </div>
      )}

      {loading && (
        <div className="air-message loading" role="status">
          Loading air-quality and weather readings...
        </div>
      )}

      {!location && !loading && (
        <div className="air-empty-state">
          <div className="air-empty-icon" aria-hidden="true">
            🌿
          </div>

          <h3>Select a location to begin</h3>

          <p>
            Choose a location to see the latest available air-quality readings
            and health guidance.
          </p>
        </div>
      )}

      {!loading && airData && (
        <>
          <section className={`air-overall ${levelClass(assessment.label)}`}>
            <div className="air-overall-main">
              <span className="air-section-tag">OVERALL AIR QUALITY</span>

              <div className="air-overall-heading">
                <h2>{assessment.label}</h2>

                {validNumber(assessment.indexValue) && (
                  <span className="air-index-pill">
                    {assessment.indexName}: {assessment.indexValue}
                  </span>
                )}
              </div>

              <p>{assessment.description || assessment.reason}</p>

              <small>
                {assessment.indexName
                  ? `Assessment based on the ${assessment.indexName} supplied by Open-Meteo.`
                  : "An overall status is not assigned without a valid air-quality index."}
              </small>
            </div>

            <div className="air-overall-symbol" aria-hidden="true">
              {assessment.label === "GOOD"
                ? "✓"
                : assessment.label === "INSUFFICIENT DATA"
                  ? "?"
                  : "!"}
            </div>
          </section>

          <section className="air-section">
            <div className="air-section-heading">
              <div>
                <span className="air-section-tag">POLLUTANT READINGS</span>

                <h2>Important Parameters</h2>

                <p>
                  Tap any parameter to understand what it measures and why it
                  matters.
                </p>
              </div>

              <span className="air-count-label">
                Showing {showAll ? airFields.length : 5} of {airFields.length}
              </span>
            </div>

            <div className="air-grid">
              {(showAll
                ? parameterStatuses
                : parameterStatuses.slice(0, 5)
              ).map(renderParameterCard)}
            </div>

            <button
              className="air-expand-button"
              type="button"
              onClick={() => setShowAll((current) => !current)}
            >
              {showAll ? "Show fewer parameters" : "View all parameters"}

              <span aria-hidden="true">{showAll ? "−" : "+"}</span>
            </button>
          </section>

          <section className="air-section air-concerns-section">
            <div className="air-section-heading">
              <div>
                <span className="air-section-tag">WHAT NEEDS ATTENTION</span>

                <h2>Main Health Concerns</h2>

                <p>
                  Pollutants classified as Moderate or worse using available
                  CPCB-based concentration categories or pollutant-specific AQI
                  readings.
                </p>
              </div>
            </div>

            {mainDrivers.length ? (
              <div className="air-driver-list">
                {mainDrivers.map((item) => (
                  <div className="air-driver-item" key={item.key}>
                    <div>
                      <strong>{item.label}</strong>
                      <span>{item.concern}</span>
                    </div>

                    <b>{item.status.label}</b>
                  </div>
                ))}
              </div>
            ) : (
              <p className="air-no-drivers">
                {assessment.label === "INSUFFICIENT DATA"
                  ? "A reliable overall assessment is not available yet. Individual pollutant drivers cannot be confirmed."
                  : "No pollutant-specific sub-index above Good was returned. This does not mean every pollutant is absent or risk-free."}
              </p>
            )}
          </section>

          <section className="air-section air-recommendations">
            <div className="air-section-heading">
              <div>
                <span className="air-section-tag">HEALTH PROTECTION</span>

                <h2>What Can You Do?</h2>

                <p>{recommendations.summary}</p>
              </div>
            </div>

            <div className="air-advice-grid">
              <div className="air-advice-card do-card">
                <h3>
                  <span aria-hidden="true">✓</span>
                  Recommended actions
                </h3>

                <ul>
                  {recommendations.do.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="air-advice-card avoid-card">
                <h3>
                  <span aria-hidden="true">!</span>
                  What to avoid
                </h3>

                <ul>
                  {recommendations.avoid.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="air-sensitive-note">
              <strong>People who may need extra care</strong>

              <p>
                Children, older adults, pregnant people, and people with asthma
                or heart or lung conditions may be more sensitive to air
                pollution. Follow individual medical advice and seek urgent care
                for severe breathing difficulty or chest pain.
              </p>
            </div>
          </section>

          <section className="air-section weather-section">
            <div className="air-section-heading">
              <div>
                <span className="air-section-tag">LOCAL CONDITIONS</span>

                <h2>Weather Conditions</h2>

                <p>
                  Weather measurements are shown separately and are not averaged
                  into the air-quality index.
                </p>
              </div>
            </div>

            <div className="air-weather-grid">
              {weatherFields.map(([label, key, unit]) => (
                <div className="air-weather-card" key={key}>
                  <span>{label}</span>

                  <strong>
                    {validNumber(weatherData?.[key])
                      ? `${weatherData[key]}${unit ? ` ${unit}` : ""}`
                      : "N/A"}
                  </strong>
                </div>
              ))}
            </div>
          </section>

          <p className="air-disclaimer">
            Health guidance is general information, not a diagnosis. AQI
            categories are based on the index returned by the data provider and
            may differ from official local advisories. Use local public-health
            alerts for urgent decisions.
          </p>
        </>
      )}

      {selectedParameter && (
        <div
          className="air-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedParameter(null);
            }
          }}
        >
          <section
            className="air-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="air-modal-title"
          >
            <button
              className="air-modal-close"
              type="button"
              onClick={() => setSelectedParameter(null)}
              aria-label="Close parameter details"
            >
              ×
            </button>

            <span className="air-section-tag">PARAMETER INFORMATION</span>

            <h2 id="air-modal-title">{selectedParameter.label}</h2>

            <p>{selectedParameter.description}</p>

            <h3>Why it matters for health</h3>

            <p>{selectedParameter.concern}</p>

            <h3>Practical step</h3>

            <p>{selectedParameter.action}</p>

            <div className="air-modal-reading">
              <span>Current reported reading</span>

              <strong>
                {validNumber(selectedParameter.value)
                  ? `${selectedParameter.value}${
                      selectedParameter.unit ? ` ${selectedParameter.unit}` : ""
                    }`
                  : "Unavailable"}
              </strong>

              {validNumber(selectedParameter.subIndex) && (
                <span>
                  Pollutant-specific US AQI: {selectedParameter.subIndex}
                </span>
              )}
            </div>

            <small>
              Where no pollutant-specific AQI is supplied, this page does not
              invent a health category from the concentration alone.
            </small>
          </section>
        </div>
      )}
    </main>
  );
}

export default Air;
