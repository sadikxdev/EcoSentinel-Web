import { useEffect, useState } from "react";
import { getWaterQuality } from "../api/waterApi";
import "../css/water.css";

const waterFields = [
  ["pH", "ph", ""],
  ["Dissolved Oxygen", "dissolvedOxygen", "mg/L"],
  ["Total Dissolved Solids", "tds", "mg/L"],
  ["Chloride", "chloride", "mg/L"],
  ["Nitrate Nitrogen", "nitrateNitrogen", "mg/L"],
  ["Total Hardness", "totalHardness", "mg/L"],
  ["Calcium Hardness", "calciumHardness", "mg/L"],
  ["Magnesium Hardness", "magnesiumHardness", "mg/L"],
  ["Iron", "iron", "mg/L"],
  ["Cadmium", "cadmium", "mg/L"],
  ["Chromium", "chromium", "mg/L"],
  ["Lead", "lead", "mg/L"],
  ["Mercury", "mercury", "mg/L"],
  ["Zinc", "zinc", "mg/L"],
];

const parseDate = (dateString) => {
  if (!dateString) return 0;

  const [date] = dateString.split(" ");
  const [day, month, year] = date.split("-");

  return new Date(year, month - 1, day).getTime();
};

const getLatestRecord = (records, stationName) => {
  let latestRecord = null;

  records.forEach((item) => {
    if (item.station !== stationName) return;

    if (
      !latestRecord ||
      parseDate(item.sampleDate) >
        parseDate(latestRecord.sampleDate)
    ) {
      latestRecord = item;
    }
  });

  return latestRecord;
};

function Water() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const normalizedSearch = search.trim().toLowerCase();

  useEffect(() => {
    if (!normalizedSearch) {
      setLocations([]);
      setLoading(false);
      setError("");
      return;
    }

    let ignore = false;

    const timeout = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getWaterQuality(normalizedSearch);

        if (!ignore) {
          setLocations(data);
        }
      } catch {
        if (!ignore) {
          setLocations([]);
          setError("Unable to fetch water quality data.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(timeout);
    };
  }, [normalizedSearch]);

  const uniqueLocations = [
    ...new Map(
      locations.map((item) => [item.station, item])
    ).values(),
  ];

  const filteredLocations = uniqueLocations
    .filter((item) =>
      [item.station, item.district].some((value) =>
        (value || "").toLowerCase().includes(normalizedSearch)
      )
    )
    .slice(0, 8);

  const selectLocation = (stationName) => {
    const record = getLatestRecord(locations, stationName);

    if (!record) return;

    setLocation(record);
    setSearch("");
    setShowSuggestions(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();

    if (loading || error || !normalizedSearch) return;

    const found = uniqueLocations.find(
      (item) => item.station?.toLowerCase() === normalizedSearch
    );

    selectLocation(
      found?.station || uniqueLocations[0]?.station
    );
  };

  return (
    <section className="water-section">
      <div className="water-location-header">
        <div>
          <span className="water-header-label">
            ECOSENTINEL · ENVIRONMENTAL MONITORING
          </span>

          <h1>Water Quality</h1>

          <p>Explore water quality monitoring stations</p>
        </div>
      </div>

      <div className="water-search-container">
        <form className="water-search-form" onSubmit={handleSearch}>
          <div className="water-search-wrapper">
            <input
              type="text"
              value={search}
              placeholder="Search water station or district..."
              autoComplete="off"
              aria-label="Search water station"
              onChange={(e) => {
                setSearch(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
            />

            {showSuggestions && normalizedSearch && (
              <div className="water-suggestions">
                {loading ? (
                  <p className="water-no-results">Searching...</p>
                ) : error ? (
                  <p className="water-no-results">{error}</p>
                ) : filteredLocations.length > 0 ? (
                  filteredLocations.map((item) => (
                    <button
                      type="button"
                      className="water-suggestion-item"
                      key={item.station}
                      onClick={() => selectLocation(item.station)}
                    >
                      <span>{item.station}</span>

                      <small>
                        {item.district || "Unknown district"}
                      </small>
                    </button>
                  ))
                ) : (
                  <p className="water-no-results">
                    No matching water stations found
                  </p>
                )}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="water-search-btn"
            disabled={loading}
          >
            Search
          </button>
        </form>
      </div>

      <div className="water-location">
        <div className="water-location-info">
          <span className="water-location-label">
            MONITORING LOCATION
          </span>

          <h2>{location?.station || "Select a location"}</h2>
        </div>

        {location && (
          <div className="water-location-details">
            <span>District</span>
            <strong>{location.district || "N/A"}</strong>

            <span>Agency</span>
            <strong>{location.agency || "N/A"}</strong>

            <span>Sample Date</span>
            <strong>{location.sampleDate || "N/A"}</strong>
          </div>
        )}
      </div>

      <div className="water-monitoring-panel">
        <div className="water-panel-heading">
          <div>
            <span className="water-panel-label">
              WATER ANALYSIS
            </span>

            <h2>Water Quality Parameters</h2>
          </div>
        </div>

        {!location ? (
          <div className="water-empty-state">
            <div className="water-empty-icon">🌊</div>

            <h3>Select a water station</h3>

            <p>
              Search for a water monitoring station to view
              its recorded water quality measurements.
            </p>
          </div>
        ) : (
          <div className="water-quality-grid">
            {waterFields.map(([label, key, unit]) => {
              const value = location[key];

              return (
                <div className="water-quality-card" key={key}>
                  <p>{label}</p>

                  <strong>
                    {value != null
                      ? `${value}${unit ? ` ${unit}` : ""}`
                      : "Unavailable"}
                  </strong>

                  <span className="water-card-status">
                    {value != null
                      ? "Recorded measurement"
                      : "Data unavailable"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default Water;
