import { useEffect, useMemo, useState } from "react";
import { getWaterQuality } from "../api/waterApi";
import "../css/water.css";

const waterFields = [
  {
    label: "pH",
    key: "ph",
    unit: "",
    meaning: "pH describes how acidic or alkaline the water is.",
    health:
      "pH is an important surface-water indicator. Values outside the selected CPCB designated-use screening range may affect aquatic conditions and how other substances behave in water.",
    action:
      "Confirm unusual pH readings with a fresh sample and investigate possible pollution sources."
  },
  {
    label: "Total Dissolved Solids (TDS)",
    key: "tds",
    unit: "mg/L",
    meaning: "TDS estimates the combined amount of dissolved substances in water.",
    health:
      "TDS alone does not identify which substances are present and cannot establish whether surface water is safe for a particular use.",
    action:
      "If TDS is unusually high or has changed suddenly, arrange testing for individual dissolved substances."
  },
  {
    label: "Nitrate Nitrogen",
    key: "nitrateNitrogen",
    unit: "mg/L",
    meaning:
      "Nitrate nitrogen indicates the amount of nitrogen present in the form of nitrate.",
    health:
      "Elevated nitrate can indicate nutrient pollution and may contribute to excessive aquatic plant and algal growth.",
    action:
      "Confirm elevated results and investigate agricultural runoff, sewage, or other possible sources."
  },
  {
    label: "Chloride",
    key: "chloride",
    unit: "mg/L",
    meaning:
      "Chloride is a naturally occurring dissolved ion that can also enter water through human activities.",
    health:
      "Chloride can help indicate salinity and changes in the water's chemical composition.",
    action:
      "Confirm elevated readings and investigate possible saline discharge or other sources."
  },
  {
    label: "Dissolved Oxygen",
    key: "dissolvedOxygen",
    unit: "mg/L",
    meaning: "Dissolved oxygen measures the oxygen present in water.",
    health:
      "Dissolved oxygen is important for aquatic life. Low values can indicate stress for fish and other organisms and may be associated with organic pollution.",
    action:
      "Confirm low dissolved-oxygen readings and investigate possible sewage, organic waste, or stagnant-water conditions."
  },
  {
    label: "Total Hardness",
    key: "totalHardness",
    unit: "mg/L",
    meaning: "Total hardness mainly reflects dissolved calcium and magnesium.",
    health:
      "Hardness describes mineral content but does not independently establish overall surface-water quality.",
    action:
      "Interpret hardness alongside other measurements and the intended water use."
  },
  {
    label: "Calcium Hardness",
    key: "calciumHardness",
    unit: "mg/L",
    meaning:
      "Calcium hardness estimates the contribution of calcium to water hardness.",
    health:
      "It helps describe mineral content and does not identify microbial or chemical contamination on its own.",
    action:
      "Interpret this together with total hardness and a broader water-quality test."
  },
  {
    label: "Magnesium Hardness",
    key: "magnesiumHardness",
    unit: "mg/L",
    meaning:
      "Magnesium hardness estimates the contribution of magnesium to water hardness.",
    health:
      "It helps describe mineral content but cannot establish whether water is suitable for a particular use.",
    action:
      "Interpret this with the other water-quality results and applicable surface-water criteria."
  },
  {
    label: "Iron",
    key: "iron",
    unit: "mg/L",
    meaning:
      "Iron can occur naturally or enter water through industrial discharges and corrosion.",
    health:
      "Iron can affect colour and may indicate a need to investigate the source when concentrations are elevated.",
    action:
      "Confirm elevated readings and investigate natural or human-related sources."
  },
  {
    label: "Zinc",
    key: "zinc",
    unit: "mg/L",
    meaning:
      "Zinc is a metal that can enter water naturally or through industrial activity.",
    health:
      "Elevated zinc can affect aquatic organisms; interpretation depends on concentration and local conditions.",
    action:
      "Confirm elevated readings with a qualified laboratory and investigate possible discharge sources."
  },
  {
    label: "Lead",
    key: "lead",
    unit: "mg/L",
    meaning:
      "Lead is a toxic metal that may enter water through industrial or other environmental contamination.",
    health:
      "Lead is toxic to people and wildlife. A result should be assessed by a qualified laboratory and relevant authority.",
    action:
      "Report confirmed or suspected lead contamination to the relevant environmental authority and avoid contact with affected water."
  },
  {
    label: "Cadmium",
    key: "cadmium",
    unit: "mg/L",
    meaning:
      "Cadmium is a toxic metal that can enter water through industrial or geological sources.",
    health:
      "Cadmium can harm aquatic organisms and may accumulate in the environment.",
    action:
      "Confirm detected cadmium and report suspected contamination to the relevant authority."
  },
  {
    label: "Chromium",
    key: "chromium",
    unit: "mg/L",
    meaning:
      "Chromium is a metal that can occur in different chemical forms; the form matters for risk assessment.",
    health:
      "Different chromium forms have different toxicity, and total chromium alone may not be enough to assess risk.",
    action:
      "Request confirmatory testing that identifies the relevant chromium form and investigate the source."
  },
  {
    label: "Mercury",
    key: "mercury",
    unit: "mg/L",
    meaning:
      "Mercury is a toxic metal that can enter water from natural or human-related sources.",
    health:
      "Mercury can affect aquatic ecosystems and may accumulate through food chains.",
    action:
      "Report detected mercury for confirmatory testing and environmental investigation."
  }
];

const initialVisibleCount = 5;

// Convert sample date into a comparable timestamp.

const parseSampleDate = (dateString) => {
  if (!dateString || typeof dateString !== "string") {
    return 0;
  }

  const parts = dateString.trim().split(" ")[0].split("-");

  if (parts.length !== 3) {
    return 0;
  }

  const [day, month, year] = parts.map(Number);

  if (!day || !month || !year) {
    return 0;
  }

  const parsed = new Date(year, month - 1, day);

  return Number.isNaN(parsed.getTime())
    ? 0
    : parsed.getTime();
};

// Get the latest sample for a selected station.

const getLatestRecord = (records, stationName) =>
  records
    .filter((item) => item.station === stationName)
    .reduce((latest, item) => {
      if (!latest) return item;

      return parseSampleDate(item.sampleDate) >
        parseSampleDate(latest.sampleDate)
        ? item
        : latest;
    }, null);

// Validate numeric values.

const validNumber = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));

// Format parameter readings.

const formatReading = (value, unit = "") =>
  validNumber(value)
    ? `${Number(value).toLocaleString(undefined, {
      maximumFractionDigits: 3
    })}${unit ? ` ${unit}` : ""}`
    : "N/A";

// Generate CSS class names from status labels.

const levelClass = (label = "") =>
  label.toLowerCase().replaceAll(" ", "-").replaceAll("/", "-");

// Display the backend score description.


const getScoreDescription = (record) => {
  if (
    record?.score === null ||
    record?.score === undefined
  ) {
    return "No valid water-quality readings are available to calculate the EcoSentinel Score.";
  }

  return `EcoSentinel Score: ${record.score}/100. Calculated using ${record.parameterCount} available water-quality parameters. Missing parameters are excluded from the calculation.`;
};


function Water() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selectedParameter, setSelectedParameter] = useState(null);

  const normalizedSearch = search.trim().toLowerCase();

  // Fetch matching water stations from the backend.

  useEffect(() => {
    if (!normalizedSearch) {
      setLocations([]);
      setLoading(false);
      setError("");
      return undefined;
    }

    let ignore = false;

    const timeout = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getWaterQuality(normalizedSearch);

        if (!ignore) {
          setLocations(Array.isArray(data) ? data : []);
        }
      } catch {
        if (!ignore) {
          setLocations([]);
          setError(
            "Unable to fetch water quality data. Please try again."
          );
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

  // Remove duplicate station names.

  const uniqueLocations = useMemo(
    () =>
      [
        ...new Map(
          locations.map((item) => [item.station, item])
        ).values()
      ],
    [locations]
  );

  // Filter station suggestions.

  const filteredLocations = useMemo(
    () =>
      uniqueLocations
        .filter((item) =>
          [item.station, item.district].some((value) =>
            (value || "")
              .toLowerCase()
              .includes(normalizedSearch)
          )
        )
        .slice(0, 8),
    [uniqueLocations, normalizedSearch]
  );

  // Select a station and its latest available record.

  const selectLocation = (stationName) => {
    const record = getLatestRecord(locations, stationName);

    if (!record) return;

    setLocation(record);
    setSearch("");
    setShowSuggestions(false);
    setShowAll(false);
    setSelectedParameter(null);
    setError("");
  };

  // Handle search form submission.

  const handleSearch = (event) => {
    event.preventDefault();

    if (loading || !normalizedSearch) return;

    const found = uniqueLocations.find(
      (item) =>
        item.station?.toLowerCase() === normalizedSearch
    );

    if (!found) {
      setError(
        "Please select a valid water station from the suggestions."
      );
      return;
    }

    selectLocation(found.station);
  };

  // Assess only pH and dissolved oxygen for the screening display.
  // The actual EcoSentinel score comes from the backend.


  const parameterStatuses = useMemo(
    () =>
      waterFields.map((field) => {
        const value = location?.[field.key];

        const scoreDetail =
          location?.scoreDetails?.[field.key];

        let status = null;

        if (field.key === "ph" && validNumber(value)) {
          status =
            Number(value) >= 6.5 &&
              Number(value) <= 8.5
              ? {
                label: "WITHIN SCREENING RANGE",
                rank: 0
              }
              : {
                label: "OUTSIDE SCREENING RANGE",
                rank: 1
              };
        } else if (
          field.key === "dissolvedOxygen" &&
          validNumber(value)
        ) {
          status =
            Number(value) >= 6
              ? {
                label: "MEETS HIGHEST SCREENING ANCHOR",
                rank: 0
              }
              : Number(value) >= 4
                ? {
                  label: "BELOW HIGHEST SCREENING ANCHOR",
                  rank: 1
                }
                : {
                  label: "LOW DISSOLVED OXYGEN",
                  rank: 2
                };
        }

        return {
          ...field,
          value,
          status,
          scoreDetail
        };
      }),
    [location]
  );


  // Recommendations are supplied by the backend.


  const recommendations = location?.recommendations || {
    label: "INSUFFICIENT DATA",
    summary:
      "No recommendations are available for this water-quality record.",
    do: [
      "Collect valid water-quality measurements.",
      "Arrange broader surface-water testing."
    ],
    avoid: [
      "Do not treat missing readings as zero.",
      "Do not assume the water is safe."
    ]
  };

  // Find parameters that need attention.

  const mainDrivers = parameterStatuses.filter(
    (item) => item.status?.rank > 0
  );

  const availableCount = parameterStatuses.filter(
    (item) => validNumber(item.value)
  ).length;

  const visibleParameters = showAll
    ? parameterStatuses
    : parameterStatuses.slice(0, initialVisibleCount);

  // Render each parameter card.

  const renderParameterCard = (item) => (
    <button
      type="button"
      className={`water-quality-card ${item.status
          ? levelClass(item.status.label)
          : "unrated"
        }`}
      key={item.key}
      onClick={() => setSelectedParameter(item)}
      aria-label={`View information about ${item.label}`}
    >
      <span className="water-card-topline">
        <span className="water-card-name">
          {item.label}
        </span>

        <span className="water-info-mark" aria-hidden="true">
          i
        </span>
      </span>

      <strong className="water-card-value">
        {formatReading(item.value, item.unit)}
      </strong>

      <span className="water-card-status">
        {item.status
          ? item.status.label
          : validNumber(item.value)
            ? "Recorded value · Informational"
            : "Data unavailable"}
      </span>

      <span className="water-card-hint">
        Tap for parameter information
      </span>
    </button>
  );

  // Close the information modal using Escape.

  useEffect(() => {
    if (!selectedParameter) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setSelectedParameter(null);
      }
    };

    window.addEventListener("keydown", closeOnEscape);

    return () =>
      window.removeEventListener(
        "keydown",
        closeOnEscape
      );
  }, [selectedParameter]);

  // Backend score and status.

  const scoreAvailable = validNumber(location?.score);

  const assessmentLabel =
    location?.status || "INSUFFICIENT DATA";

  return (
    <main className="water-section">

      {/* Header */}

      <header className="water-location-header">
        <div>
          <span className="water-header-label">
            ECOSENTINEL · ENVIRONMENTAL MONITORING
          </span>

          <h1>Water Quality</h1>

          <p>
            Understand surface-water measurements and take
            practical steps to protect water quality.
          </p>
        </div>
      </header>

      {/* Search */}

      <section
        className="water-search-container"
        aria-label="Find water quality results"
      >
        <form
          className="water-search-form"
          onSubmit={handleSearch}
        >
          <div className="water-search-wrapper">
            <input
              type="text"
              value={search}
              placeholder="Search water station or district..."
              autoComplete="off"
              aria-label="Search water station or district"
              aria-expanded={
                showSuggestions &&
                Boolean(normalizedSearch)
              }
              onChange={(event) => {
                setSearch(event.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() =>
                setTimeout(
                  () => setShowSuggestions(false),
                  150
                )
              }
            />

            {showSuggestions && normalizedSearch && (
              <div className="water-suggestions">
                {loading ? (
                  <p className="water-no-results">
                    Searching...
                  </p>
                ) : error ? (
                  <p className="water-no-results">
                    {error}
                  </p>
                ) : filteredLocations.length ? (
                  filteredLocations.map((item) => (
                    <button
                      type="button"
                      className="water-suggestion-item"
                      key={item.station}
                      onMouseDown={(event) =>
                        event.preventDefault()
                      }
                      onClick={() =>
                        selectLocation(item.station)
                      }
                    >
                      <span>{item.station}</span>

                      <small>
                        {item.district ||
                          "District not provided"}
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
            disabled={loading || !normalizedSearch}
          >
            {loading
              ? "Searching..."
              : "Search Location"}
          </button>
        </form>
      </section>

      {/* Selected Location */}

      <section className="water-location">
        <div className="water-location-info">
          <span className="water-location-label">
            MONITORING LOCATION
          </span>

          <h2>
            {location?.station || "Select a location"}
          </h2>

          {location?.district && (
            <p>{location.district}</p>
          )}
        </div>

        {location && (
          <div className="water-location-details">
            <span>Sample date</span>

            <strong>
              {location.sampleDate || "Not provided"}
            </strong>
          </div>
        )}
      </section>

      {/* Loading and Error Messages */}

      {error && (
        <div
          className="water-message error"
          role="alert"
        >
          {error}
        </div>
      )}

      {loading && (
        <div
          className="water-message loading"
          role="status"
        >
          Loading water-quality readings...
        </div>
      )}

      {/* Empty State */}

      {!location && !loading && (
        <div className="water-empty-state">
          <div
            className="water-empty-icon"
            aria-hidden="true"
          >
            💧
          </div>

          <h3>Select a water monitoring location</h3>

          <p>
            Search by station or district to see the
            available measurements and water-quality
            guidance.
          </p>
        </div>
      )}

      {/* Selected Location Data */}

      {location && !loading && (
        <>
          {/* EcoSentinel Score */}

          <section
            className={`water-assessment ${levelClass(
              assessmentLabel
            )}`}
          >
            <div className="water-assessment-main">
              <span className="water-panel-label">
                ECOSENTINEL WATER SCORE
              </span>

              <div className="water-assessment-heading">
                <h2>{assessmentLabel}</h2>
              </div>

              <div className="water-score-row">
                <strong>
                  {scoreAvailable
                    ? `${location.score}/100`
                    : "Not calculated"}
                </strong>

                <span>
                  {scoreAvailable
                    ? `Confidence: ${location.confidence || "LIMITED"
                    }`
                    : "Insufficient indicator data"}
                </span>
              </div>

              <p>
                {getScoreDescription(location)}
              </p>


              <small>
                The EcoSentinel Score uses all valid available water-quality
                parameters with equal weighting. Missing readings are
                excluded rather than treated as zero. This is a
                project-specific surface-water screening estimate, not
                an official CPCB Water Quality Index or water-use
                classification.
              </small>

            </div>

            <div
              className="water-assessment-icon"
              aria-hidden="true"
            >
              {assessmentLabel === "GOOD"
                ? "✓"
                : assessmentLabel === "INSUFFICIENT DATA"
                  ? "?"
                  : "!"}
            </div>
          </section>

          {/* Water Parameters */}

          <section className="water-monitoring-panel">
            <div className="water-panel-heading">
              <div>
                <span className="water-panel-label">
                  RECORDED MEASUREMENTS
                </span>

                <h2>Important Parameters</h2>

                <p>
                  {availableCount} of {waterFields.length}{" "}
                  parameters have readings.
                </p>
              </div>

              <span className="water-count-label">
                Showing {visibleParameters.length} of{" "}
                {waterFields.length}
              </span>
            </div>

            <div className="water-quality-grid">
              {visibleParameters.map(renderParameterCard)}
            </div>

            <button
              type="button"
              className="water-expand-btn"
              onClick={() =>
                setShowAll((current) => !current)
              }
              aria-expanded={showAll}
            >
              {showAll
                ? "Show fewer parameters"
                : "View all parameters"}

              <span aria-hidden="true">
                {showAll ? "−" : "+"}
              </span>
            </button>
          </section>

          {/* Main Water Quality Concerns */}

          <section className="water-concerns-section">
            <div className="water-section-heading">
              <div>
                <span className="water-panel-label">
                  WHAT NEEDS ATTENTION
                </span>

                <h2>Main Water Quality Concerns</h2>

                <p>
                  Screening indicators that are outside or
                  below the selected reference anchors.
                </p>
              </div>
            </div>

            {mainDrivers.length ? (
              <div className="water-driver-list">
                {mainDrivers.map((item) => (
                  <div
                    className="water-driver-item"
                    key={item.key}
                  >
                    <div>
                      <strong>{item.label}</strong>

                      <span>{item.action}</span>
                    </div>

                    <b>{item.status.label}</b>
                  </div>
                ))}
              </div>
            ) : (
              <p className="water-no-drivers">
                {assessmentLabel === "INSUFFICIENT DATA"
                  ? "Both pH and dissolved oxygen are required to calculate the EcoSentinel score."
                  : "No pH or dissolved-oxygen screening concern was identified. Other parameters still require separate assessment."}
              </p>
            )}
          </section>

          {/* Do's and Don'ts */}

          <section className="water-health-section">
            <div className="water-section-heading">
              <div>
                <span className="water-panel-label">
                  ENVIRONMENTAL ACTIONS
                </span>

                <h2>What Can You Do?</h2>

                <p>{recommendations.summary}</p>
              </div>
            </div>

            <div className="water-advice-grid">
              <article className="water-advice-card do-card">
                <h3>
                  <span aria-hidden="true">✓</span>
                  Recommended actions
                </h3>

                <ul>
                  {(recommendations.do || []).map(
                    (item, index) => (
                      <li key={`${index}-${item}`}>
                        {item}
                      </li>
                    )
                  )}
                </ul>
              </article>

              <article className="water-advice-card water-avoid-card avoid-card">
                <h3>
                  <span aria-hidden="true">!</span>
                  What to avoid
                </h3>

                <ul>
                  {(recommendations.avoid || []).map(
                    (item, index) => (
                      <li key={`${index}-${item}`}>
                        {item}
                      </li>
                    )
                  )}
                </ul>
              </article>
            </div>

            <aside className="water-sensitive-note">
              <strong>Important water-use caution</strong>

              <p>
                This dataset is for surface-water monitoring.
                Do not use this score to decide whether water
                is safe for drinking, cooking, bathing, or
                recreation. Use appropriate laboratory
                testing and official guidance for the
                intended use.
              </p>
            </aside>
          </section>

          {/* Disclaimer */}


          <p className="water-disclaimer">
            The EcoSentinel Score is a project-specific surface-water
            screening estimate calculated using all valid available
            water-quality parameters with equal weighting. Missing
            readings are excluded from the calculation. The score is
            not an official CPCB index or water-use classification and
            cannot establish drinking-water or bathing safety.
          </p>

        </>
      )}

      {/* Parameter Information Modal */}

      {selectedParameter && location && (
        <div
          className="water-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedParameter(null);
            }
          }}
        >
          <section
            className="water-parameter-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="water-modal-title"
          >
            <button
              type="button"
              className="water-modal-close"
              onClick={() => setSelectedParameter(null)}
              aria-label="Close parameter information"
            >
              ×
            </button>

            <span className="water-panel-label">
              PARAMETER INFORMATION
            </span>

            <h2 id="water-modal-title">
              {selectedParameter.label}
            </h2>

            <div className="water-modal-reading">
              <span>Recorded value</span>

              <strong>
                {formatReading(
                  selectedParameter.value,
                  selectedParameter.unit
                )}
              </strong>

              {selectedParameter.status && (
                <span>
                  Status: {selectedParameter.status.label}
                </span>
              )}
            </div>

            <h3>What does it measure?</h3>
            <p>{selectedParameter.meaning}</p>

            <h3>Why does it matter?</h3>
            <p>{selectedParameter.health}</p>

            <h3>What can you do?</h3>
            <p>{selectedParameter.action}</p>


            <small>
              {selectedParameter.scoreDetail
                ? `This parameter contributed ${selectedParameter.scoreDetail.score}/100 to the EcoSentinel Score.`
                : "This parameter did not contribute to the score because its reading was unavailable or invalid."}
            </small>

          </section>
        </div>
      )}
    </main>
  );
}

export default Water;