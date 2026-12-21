
import { useEffect, useMemo, useState } from "react";
import { getWaterQuality } from "../api/waterApi";
import "../css/water.css";

const waterFields = [
  {
    label: "pH",
    key: "ph",
    unit: "",
    meaning: "pH describes how acidic or alkaline the water is.",
    health: "pH is mainly an operational and acceptability indicator. An unusual value can affect taste, corrosion, and how other substances behave in water.",
    action: "If the result is outside the applicable drinking-water range, use a verified alternative source for drinking and cooking until the water has been assessed.",
  },
  {
    label: "Total Dissolved Solids (TDS)",
    key: "tds",
    unit: "mg/L",
    meaning: "TDS estimates the combined amount of dissolved substances in water.",
    health: "TDS alone does not identify which substances are present and cannot establish whether water is safe to drink.",
    action: "If TDS is unusually high or has changed suddenly, arrange testing for the individual dissolved substances rather than relying on TDS alone.",
  },
  {
    label: "Nitrate Nitrogen",
    key: "nitrateNitrogen",
    unit: "mg/L",
    meaning: "Nitrate nitrogen indicates the amount of nitrogen present in the form of nitrate.",
    health: "High nitrate in drinking water can be particularly harmful to infants, including by increasing the risk of methemoglobinemia (blue-baby syndrome).",
    action: "If nitrate may exceed the applicable limit, do not use the water to prepare infant formula. Use a verified safe source and arrange confirmatory testing. Boiling does not remove nitrate.",
  },
  {
    label: "Chloride",
    key: "chloride",
    unit: "mg/L",
    meaning: "Chloride is a naturally occurring dissolved ion that can also enter water through human activities.",
    health: "Chloride is often used as an indicator of salinity and water acceptability. A chloride result by itself does not determine whether water is safe.",
    action: "If levels are elevated, confirm the result and investigate the source. Consider a tested alternative for drinking and cooking if the water has changed noticeably.",
  },
  {
    label: "Dissolved Oxygen",
    key: "dissolvedOxygen",
    unit: "mg/L",
    meaning: "Dissolved oxygen measures the oxygen present in water.",
    health: "It is useful for understanding aquatic conditions, but it is not a direct test of whether water is safe for people to drink.",
    action: "Do not use dissolved oxygen alone to decide whether water is suitable for drinking, bathing, or other household uses.",
  },
  {
    label: "Total Hardness",
    key: "totalHardness",
    unit: "mg/L",
    meaning: "Total hardness mainly reflects dissolved calcium and magnesium.",
    health: "Hardness mostly affects scaling, soap use, and taste. It is not, by itself, a complete measure of drinking-water safety.",
    action: "If hardness is high, check for scale build-up and follow appliance or treatment-system guidance. Do not assume softening makes contaminated water safe.",
  },
  {
    label: "Calcium Hardness",
    key: "calciumHardness",
    unit: "mg/L",
    meaning: "Calcium hardness estimates the contribution of calcium to water hardness.",
    health: "It helps describe mineral content and scaling potential; it does not identify microbial or chemical contamination on its own.",
    action: "Interpret this together with total hardness and a complete water test, not as a stand-alone safety result.",
  },
  {
    label: "Magnesium Hardness",
    key: "magnesiumHardness",
    unit: "mg/L",
    meaning: "Magnesium hardness estimates the contribution of magnesium to water hardness.",
    health: "It helps describe mineral content. A single magnesium-hardness value cannot establish whether water is safe to drink.",
    action: "Interpret this with the other water-quality results and the applicable standard for the intended water use.",
  },
  {
    label: "Iron",
    key: "iron",
    unit: "mg/L",
    meaning: "Iron can occur naturally in groundwater or enter water through corrosion and other sources.",
    health: "Iron commonly affects colour, taste, staining, and acceptability. Its presence can also indicate a need to investigate the source or plumbing.",
    action: "If water is rusty, discoloured, or has an unusual taste, use a verified alternative for drinking and cooking while the source is checked.",
  },
  {
    label: "Zinc",
    key: "zinc",
    unit: "mg/L",
    meaning: "Zinc is a mineral that can enter water naturally or from plumbing materials.",
    health: "At elevated levels it can affect taste and may cause gastrointestinal effects. The result should be compared with the relevant standard.",
    action: "If the value is above the applicable limit, confirm it with a qualified laboratory and use a tested alternative source for drinking and cooking.",
  },
  {
    label: "Lead",
    key: "lead",
    unit: "mg/L",
    meaning: "Lead is a toxic metal that may enter water from plumbing, fittings, or environmental contamination.",
    health: "Lead exposure is harmful, especially for children and during pregnancy. No level of lead exposure is considered risk-free.",
    action: "If lead is detected or suspected, use a verified lead-safe alternative for drinking, cooking, and preparing infant formula. Boiling does not remove lead; seek professional testing and plumbing advice.",
  },
  {
    label: "Cadmium",
    key: "cadmium",
    unit: "mg/L",
    meaning: "Cadmium is a toxic metal that can enter water through industrial or geological sources.",
    health: "Long-term exposure can harm the kidneys and bones. A measured result should be assessed against the applicable drinking-water limit.",
    action: "If cadmium is detected above the relevant limit, stop using that source for drinking and cooking and use a verified alternative while confirming the result.",
  },
  {
    label: "Chromium",
    key: "chromium",
    unit: "mg/L",
    meaning: "Chromium is a metal that can occur in different chemical forms; the form matters for health assessment.",
    health: "Different chromium forms have different toxicity. A total chromium result may not provide enough information to assess the specific risk.",
    action: "If chromium is elevated, request confirmatory testing that identifies the relevant chromium form and use a verified alternative source for drinking and cooking until assessed.",
  },
  {
    label: "Mercury",
    key: "mercury",
    unit: "mg/L",
    meaning: "Mercury is a toxic metal that can enter water from natural or human-related sources.",
    health: "Mercury can affect the nervous system and kidneys. The type of mercury and exposure route influence the health risk.",
    action: "If mercury is detected, use a verified alternative source for drinking and cooking and arrange confirmatory testing by a qualified laboratory.",
  },
];

const initialVisibleCount = 5;

const waterStandards = {
  ph: { min: 6.5, max: 8.5, type: "range" },
  tds: { acceptable: 500, permissible: 2000 },
  nitrateNitrogen: { acceptable: 10.16, permissible: 10.16 },
  chloride: { acceptable: 250, permissible: 1000 },
  totalHardness: { acceptable: 200, permissible: 600 },
  iron: { acceptable: 0.3, permissible: 0.3 },
  zinc: { acceptable: 5, permissible: 15 },
  lead: { acceptable: 0.01, permissible: 0.01 },
  cadmium: { acceptable: 0.003, permissible: 0.003 },
  chromium: { acceptable: 0.05, permissible: 0.05 },
  mercury: { acceptable: 0.001, permissible: 0.001 },
};

const parseSampleDate = (dateString) => {
  if (!dateString || typeof dateString !== "string") return 0;

  const parts = dateString.trim().split(" ")[0].split("-");

  if (parts.length !== 3) return 0;

  const [day, month, year] = parts.map(Number);

  if (!day || !month || !year) return 0;

  const parsed = new Date(year, month - 1, day);

  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
};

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

const validNumber = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));

const formatReading = (value, unit = "") =>
  validNumber(value)
    ? `${Number(value).toLocaleString(undefined, {
        maximumFractionDigits: 3,
      })}${unit ? ` ${unit}` : ""}`
    : "N/A";

const levelClass = (label = "") =>
  label.toLowerCase().replaceAll(" ", "-").replaceAll("/", "-");

const classifyParameter = (field, value) => {
  if (!validNumber(value)) return null;

  const standard = waterStandards[field.key];

  if (!standard) return null;

  const number = Number(value);

  if (standard.type === "range") {
    if (number >= standard.min && number <= standard.max) {
      return {
        label: "WITHIN RANGE",
        rank: 0,
        reference: "BIS IS 10500",
      };
    }

    return {
      label: "OUT OF RANGE",
      rank: 2,
      reference: "BIS IS 10500",
    };
  }

  if (number <= standard.acceptable) {
    return {
      label: "ACCEPTABLE",
      rank: 0,
      reference: "BIS IS 10500",
    };
  }

  if (number <= standard.permissible) {
    return {
      label: "ABOVE ACCEPTABLE",
      rank: 1,
      reference: "BIS IS 10500",
    };
  }

  return {
    label:
      standard.acceptable === standard.permissible
        ? "EXCEEDS LIMIT"
        : "ABOVE PERMISSIBLE",
    rank: 2,
    reference: "BIS IS 10500",
  };
};

const getOverallAssessment = (parameterStatuses) => {
  const assessed = parameterStatuses.filter((item) => item.status);

  if (!assessed.length) {
    return {
      label: "INSUFFICIENT DATA",
      description:
        "There are not enough comparable readings to assess the listed water-quality reference values.",
    };
  }

  const concerns = assessed.filter((item) => item.status.rank === 2);
  const aboveAcceptable = assessed.filter(
    (item) => item.status.rank === 1,
  );

  if (concerns.length) {
    return {
      label: "POTENTIAL CONCERN",
      description:
        `${concerns.length} measured parameter(s) exceed the selected reference limit. ` +
        "Confirm the results with a qualified laboratory and investigate the source.",
    };
  }

  if (aboveAcceptable.length) {
    return {
      label: "ABOVE ACCEPTABLE",
      description:
        `${aboveAcceptable.length} parameter(s) are above the acceptable value. ` +
        "Review the results and compare them with the applicable permissible limits.",
    };
  }

  return {
    label: "NO LISTED EXCEEDANCE",
    description:
      "No exceedance was found among the parameters that could be compared. This does not certify the water as safe to drink.",
  };
};

const recommendationsFor = (assessment, mainDrivers) => {
  if (assessment.label === "POTENTIAL CONCERN") {
    return {
      summary:
        "One or more measured values exceed the selected reference limits. Take precautions while the results are confirmed.",
      do: [
        "Use a verified safe alternative source for drinking and cooking until the concern is assessed.",
        "Arrange confirmatory testing through a qualified water-testing laboratory.",
        "Investigate the source of the contamination with the relevant local authority.",
        ...mainDrivers.slice(0, 2).map(
          (item) => `${item.label}: ${item.action}`,
        ),
      ],
      avoid: [
        "Do not assume boiling removes dissolved chemicals or heavy metals.",
        "Do not use an unverified source for infant formula.",
        "Do not treat this assessment as a drinking-water safety certificate.",
      ],
    };
  }

  if (assessment.label === "ABOVE ACCEPTABLE") {
    return {
      summary:
        "Some readings are above their acceptable values. Further testing and source assessment are recommended.",
      do: [
        "Review the parameters marked Above Acceptable.",
        "Check the applicable permissible limits and intended water use.",
        "Arrange a complete laboratory test before using the source as drinking water.",
        "Monitor whether the measurements increase or decrease in future samples.",
      ],
      avoid: [
        "Do not assume that an acceptable-range comparison proves water is safe.",
        "Do not rely on taste, smell or appearance to identify contamination.",
      ],
    };
  }

  if (assessment.label === "NO LISTED EXCEEDANCE") {
    return {
      summary:
        "The measured parameters did not exceed their selected reference values. Other tests are still required to assess overall water quality.",
      do: [
        "Continue monitoring the water source.",
        "Arrange microbiological testing, including E. coli.",
        "Check for other relevant contaminants not included in this dataset.",
        "Use a complete laboratory report when making drinking-water decisions.",
      ],
      avoid: [
        "Do not interpret this result as a guarantee of drinking-water safety.",
        "Do not assume missing parameters are zero or acceptable.",
      ],
    };
  }

  return {
    summary:
      "There is not enough comparable information to assess the water-quality condition.",
    do: [
      "Check again when more complete measurements are available.",
      "Arrange a complete laboratory water-quality test.",
      "Use a verified safe source for drinking and cooking while safety is uncertain.",
    ],
    avoid: [
      "Do not treat unavailable readings as zero.",
      "Do not use this incomplete assessment to certify water as potable.",
    ],
  };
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
          setError("Unable to fetch water quality data. Please try again.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(timeout);
    };
  }, [normalizedSearch]);

  const uniqueLocations = useMemo(
    () => [...new Map(locations.map((item) => [item.station, item])).values()],
    [locations],
  );

  const filteredLocations = useMemo(
    () =>
      uniqueLocations
        .filter((item) =>
          [item.station, item.district].some((value) =>
            (value || "").toLowerCase().includes(normalizedSearch),
          ),
        )
        .slice(0, 8),
    [uniqueLocations, normalizedSearch],
  );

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

  const handleSearch = (event) => {
    event.preventDefault();

    if (loading || !normalizedSearch) return;

    const found = uniqueLocations.find(
      (item) => item.station?.toLowerCase() === normalizedSearch,
    );

    if (!found) {
      setError("Please select a valid water station from the suggestions.");
      return;
    }

    selectLocation(found.station);
  };

  const parameterStatuses = useMemo(
    () =>
      waterFields.map((field) => {
        const value = location?.[field.key];

        return {
          ...field,
          value,
          status: classifyParameter(field, value),
        };
      }),
    [location],
  );

  const assessment = useMemo(
    () => getOverallAssessment(parameterStatuses),
    [parameterStatuses],
  );

  const mainDrivers = parameterStatuses.filter(
    (item) => item.status && item.status.rank > 0,
  );

  const recommendations = useMemo(
    () => recommendationsFor(assessment, mainDrivers),
    [assessment, mainDrivers],
  );

  const availableCount = parameterStatuses.filter((item) =>
    validNumber(item.value),
  ).length;

  const visibleParameters = showAll
    ? parameterStatuses
    : parameterStatuses.slice(0, initialVisibleCount);

  const renderParameterCard = (item) => (
    <button
      type="button"
      className={`water-quality-card ${
        item.status ? levelClass(item.status.label) : "unrated"
      }`}
      key={item.key}
      onClick={() => setSelectedParameter(item)}
      aria-label={`View information about ${item.label}`}
    >
      <span className="water-card-topline">
        <span className="water-card-name">{item.label}</span>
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
            ? "Reading available · No health category"
            : "Data unavailable"}
      </span>

      <span className="water-card-hint">Tap for health information</span>
    </button>
  );

  useEffect(() => {
    if (!selectedParameter) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setSelectedParameter(null);
    };

    window.addEventListener("keydown", closeOnEscape);

    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedParameter]);

  return (
    <main className="water-section">
      <header className="water-location-header">
        <div>
          <span className="water-header-label">
            ECOSENTINEL · PERSONAL HEALTH
          </span>

          <h1>Water Quality</h1>

          <p>
            Understand water measurements and take practical steps to protect
            water quality.
          </p>
        </div>
      </header>

      <section
        className="water-search-container"
        aria-label="Find water quality results"
      >
        <form className="water-search-form" onSubmit={handleSearch}>
          <div className="water-search-wrapper">
            <input
              type="text"
              value={search}
              placeholder="Search water station or district..."
              autoComplete="off"
              aria-label="Search water station or district"
              aria-expanded={showSuggestions && Boolean(normalizedSearch)}
              onChange={(event) => {
                setSearch(event.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() =>
                setTimeout(() => setShowSuggestions(false), 150)
              }
            />

            {showSuggestions && normalizedSearch && (
              <div className="water-suggestions">
                {loading ? (
                  <p className="water-no-results">Searching...</p>
                ) : error ? (
                  <p className="water-no-results">{error}</p>
                ) : filteredLocations.length ? (
                  filteredLocations.map((item) => (
                    <button
                      type="button"
                      className="water-suggestion-item"
                      key={item.station}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectLocation(item.station)}
                    >
                      <span>{item.station}</span>
                      <small>
                        {item.district || "District not provided"}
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
            {loading ? "Searching..." : "Search Location"}
          </button>
        </form>
      </section>

      <section className="water-location">
        <div className="water-location-info">
          <span className="water-location-label">
            MONITORING LOCATION
          </span>

          <h2>{location?.station || "Select a location"}</h2>

          {location?.district && <p>{location.district}</p>}
        </div>

        {location && (
          <div className="water-location-details">
            <span>Sample date</span>
            <strong>{location.sampleDate || "Not provided"}</strong>
          </div>
        )}
      </section>

      {error && (
        <div className="water-message error" role="alert">
          {error}
        </div>
      )}

      {loading && (
        <div className="water-message loading" role="status">
          Loading water-quality readings...
        </div>
      )}

      {!location && !loading && (
        <div className="water-empty-state">
          <div className="water-empty-icon" aria-hidden="true">
            💧
          </div>

          <h3>Select a water monitoring location</h3>

          <p>
            Search by station or district to see the available measurements
            and water-quality guidance.
          </p>
        </div>
      )}

      {location && !loading && (
        <>
          <section
            className={`water-assessment ${levelClass(assessment.label)}`}
          >
            <div className="water-assessment-main">
              <span className="water-panel-label">
                OVERALL WATER QUALITY
              </span>

              <div className="water-assessment-heading">
                <h2>{assessment.label}</h2>
              </div>

              <p>{assessment.description}</p>

              <small>
                Comparison based on selected BIS IS 10500 drinking-water
                reference values. This is not a drinking-water safety
                certification.
              </small>
            </div>

            <div className="water-assessment-icon" aria-hidden="true">
              {assessment.label === "NO LISTED EXCEEDANCE"
                ? "✓"
                : assessment.label === "INSUFFICIENT DATA"
                  ? "?"
                  : "!"}
            </div>
          </section>

          <section className="water-monitoring-panel">
            <div className="water-panel-heading">
              <div>
                <span className="water-panel-label">
                  RECORDED MEASUREMENTS
                </span>

                <h2>Important Parameters</h2>

                <p>
                  {availableCount} of {waterFields.length} parameters have
                  readings.
                </p>
              </div>

              <span className="water-count-label">
                Showing {visibleParameters.length} of {waterFields.length}
              </span>
            </div>

            <div className="water-quality-grid">
              {visibleParameters.map(renderParameterCard)}
            </div>

            <button
              type="button"
              className="water-expand-btn"
              onClick={() => setShowAll((current) => !current)}
              aria-expanded={showAll}
            >
              {showAll
                ? "Show fewer parameters"
                : "View all parameters"}

              <span aria-hidden="true">{showAll ? "−" : "+"}</span>
            </button>
          </section>

          <section className="water-concerns-section">
            <div className="water-section-heading">
              <div>
                <span className="water-panel-label">
                  WHAT NEEDS ATTENTION
                </span>

                <h2>Main Water Quality Concerns</h2>

                <p>
                  Parameters that are above their selected drinking-water
                  reference values.
                </p>
              </div>
            </div>

            {mainDrivers.length ? (
              <div className="water-driver-list">
                {mainDrivers.map((item) => (
                  <div className="water-driver-item" key={item.key}>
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
                {assessment.label === "INSUFFICIENT DATA"
                  ? "There are not enough comparable readings to identify water-quality concerns."
                  : "No measured parameter is above its selected reference value. Missing parameters and other possible contaminants still need testing."}
              </p>
            )}
          </section>

          <section className="water-health-section">
            <div className="water-section-heading">
              <div>
                <span className="water-panel-label">
                  HEALTH PROTECTION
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
                  {recommendations.do.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>

              <article className="water-advice-card water-avoid-card avoid-card">
                <h3>
                  <span aria-hidden="true">!</span>
                  What to avoid
                </h3>

                <ul>
                  {recommendations.avoid.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            </div>

            <aside className="water-sensitive-note">
              <strong>Extra care for infants and vulnerable people</strong>

              <p>
                Use water confirmed safe for infant formula and for people
                with higher health vulnerability. If contamination is
                suspected, seek local public-health or clinical advice.
              </p>
            </aside>
          </section>

          <p className="water-disclaimer">
            Health guidance is general information, not a laboratory
            certification or medical diagnosis. Drinking-water reference
            values are used only for indicative comparison. This dataset
            does not include every chemical or microbiological test required
            to establish drinking-water safety. Dissolved oxygen and
            individual hardness measurements are informational indicators.
            Missing measurements are not treated as zero.
          </p>
        </>
      )}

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
                  selectedParameter.unit,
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

            <h3>Why does it matter for health?</h3>
            <p>{selectedParameter.health}</p>

            <h3>What can you do?</h3>
            <p>{selectedParameter.action}</p>

            <small>
              {selectedParameter.status
                ? `Reference comparison: ${selectedParameter.status.reference}.`
                : "No drinking-water category is assigned to this parameter in the current assessment."}
            </small>
          </section>
        </div>
      )}
    </main>
  );
}

export default Water;
