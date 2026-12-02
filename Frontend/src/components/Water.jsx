import { useEffect, useMemo, useState } from "react";
import { getWaterQuality } from "../api/waterApi";
import "../css/water.css";

// Keep these field keys aligned with the water records returned by the API.
// The displayed readings are the user's data; no sample values are hard-coded here.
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

const parseSampleDate = (dateString) => {
  if (!dateString || typeof dateString !== "string") return 0;
  const datePart = dateString.trim().split(" ")[0];
  const parts = datePart.split("-");
  if (parts.length !== 3) return 0;
  const [day, month, year] = parts.map(Number);
  if (!day || !month || !year) return 0;
  const parsed = new Date(year, month - 1, day);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
};

const getLatestRecord = (records, stationName) => {
  return records
    .filter((item) => item.station === stationName)
    .reduce((latest, item) => {
      if (!latest) return item;
      return parseSampleDate(item.sampleDate) > parseSampleDate(latest.sampleDate)
        ? item
        : latest;
    }, null);
};

const hasReading = (value) =>
  value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));

const formatReading = (value, unit) => {
  if (!hasReading(value)) return "Unavailable";
  return `${value}${unit ? ` ${unit}` : ""}`;
};

function Water() {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showAllParameters, setShowAllParameters] = useState(false);
  const [activeParameter, setActiveParameter] = useState(null);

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
        if (!ignore) setLocations(Array.isArray(data) ? data : []);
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
    [locations]
  );

  const filteredLocations = useMemo(
    () =>
      uniqueLocations
        .filter((item) =>
          [item.station, item.district].some((value) =>
            (value || "").toLowerCase().includes(normalizedSearch)
          )
        )
        .slice(0, 8),
    [uniqueLocations, normalizedSearch]
  );

  const selectLocation = (stationName) => {
    const record = getLatestRecord(locations, stationName);
    if (!record) return;
    setLocation(record);
    setSearch("");
    setShowSuggestions(false);
    setShowAllParameters(false);
    setActiveParameter(null);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    if (loading || error || !normalizedSearch) return;
    const found = uniqueLocations.find(
      (item) => item.station?.toLowerCase() === normalizedSearch
    );
    selectLocation(found?.station || uniqueLocations[0]?.station);
  };

  const availableCount = location
    ? waterFields.filter((field) => hasReading(location[field.key])).length
    : 0;
  const visibleFields = showAllParameters
    ? waterFields
    : waterFields.slice(0, initialVisibleCount);

  useEffect(() => {
    if (!activeParameter) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setActiveParameter(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activeParameter]);

  return (
    <main className="water-section">
      <header className="water-location-header">
        <div>
          <span className="water-header-label">ECOSENTINEL · HEALTH GUIDE</span>
          <h1>Water Quality &amp; Your Health</h1>
          <p>Understand water test results and make safer choices for everyday use.</p>
        </div>
      </header>

      <section className="water-search-container" aria-label="Find water quality results">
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
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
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
                      <small>{item.district || "District not provided"}</small>
                    </button>
                  ))
                ) : (
                  <p className="water-no-results">No matching water stations found</p>
                )}
              </div>
            )}
          </div>
          <button type="submit" className="water-search-btn" disabled={loading || !normalizedSearch}>
            {loading ? "Searching..." : "Search"}
          </button>
        </form>
        {error && <p className="water-error-message" role="alert">{error}</p>}
      </section>

      <section className="water-location" aria-label="Selected monitoring location">
        <div className="water-location-info">
          <span className="water-location-label">SELECTED LOCATION</span>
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

      {!location ? (
        <section className="water-empty-state">
          <div className="water-empty-icon" aria-hidden="true">💧</div>
          <h2>Choose a water monitoring location</h2>
          <p>Search by station or district to view the measurements available for that location.</p>
        </section>
      ) : (
        <>
          <section className="water-assessment" aria-labelledby="water-assessment-title">
            <div className="water-assessment-icon" aria-hidden="true">!</div>
            <div>
              <span className="water-panel-label">HEALTH ASSESSMENT</span>
              <h2 id="water-assessment-title">Insufficient data to confirm drinking-water safety</h2>
              <p>
                The available measurements are useful indicators, but a safe/unsafe conclusion
                requires validated limits for the intended use and a complete test. These readings
                alone do not confirm that water is safe to drink.
              </p>
            </div>
          </section>

          <section className="water-monitoring-panel">
            <div className="water-panel-heading">
              <div>
                <span className="water-panel-label">RECORDED MEASUREMENTS</span>
                <h2>Water quality parameters</h2>
                <p>{availableCount} of {waterFields.length} listed parameters have readings</p>
              </div>
            </div>

            <div className="water-quality-grid">
              {visibleFields.map((field) => {
                const value = location[field.key];
                return (
                  <button
                    type="button"
                    className={`water-quality-card ${hasReading(value) ? "has-reading" : "no-reading"}`}
                    key={field.key}
                    onClick={() => setActiveParameter(field)}
                    aria-label={`More information about ${field.label}`}
                  >
                    <span className="water-card-topline">
                      <span className="water-card-name">{field.label}</span>
                      <span className="water-info-mark" aria-hidden="true">i</span>
                    </span>
                    <strong>{formatReading(value, field.unit)}</strong>
                    <span className="water-card-status">
                      {hasReading(value) ? "Recorded measurement" : "Data unavailable"}
                    </span>
                  </button>
                );
              })}
            </div>

            {waterFields.length > initialVisibleCount && (
              <button
                type="button"
                className="water-expand-btn"
                onClick={() => setShowAllParameters((current) => !current)}
                aria-expanded={showAllParameters}
              >
                {showAllParameters ? "Show fewer parameters" : "View all parameters"}
                <span aria-hidden="true">{showAllParameters ? "−" : "+"}</span>
              </button>
            )}
          </section>

          <section className="water-health-section">
            <div className="water-section-heading">
              <span className="water-panel-label">PRACTICAL HEALTH GUIDANCE</span>
              <h2>What should you do?</h2>
              <p>Use these precautions while you check the complete results for your water source.</p>
            </div>
            <div className="water-advice-grid">
              <article className="water-advice-card">
                <h3><span aria-hidden="true">✓</span> Safer everyday choices</h3>
                <ul>
                  <li>Use a verified safe water source for drinking, cooking, and preparing infant formula when safety is uncertain.</li>
                  <li>Use a qualified laboratory for a complete test, including microbiological indicators such as E. coli.</li>
                  <li>Follow the maintenance and replacement schedule for any household water treatment system.</li>
                </ul>
              </article>
              <article className="water-advice-card water-avoid-card">
                <h3><span aria-hidden="true">!</span> Do not rely on these shortcuts</h3>
                <ul>
                  <li>Clear appearance, normal taste, and absence of smell do not prove that water is safe.</li>
                  <li>Boiling can reduce many microbial risks, but it does not remove dissolved chemicals or heavy metals.</li>
                  <li>A single parameter or this dataset alone cannot certify water as potable.</li>
                </ul>
              </article>
            </div>
            <aside className="water-sensitive-note">
              <strong>Extra care for infants and vulnerable people</strong>
              <p>Use water confirmed safe for infant formula and for people with higher health vulnerability. If contamination is suspected, seek local public-health or clinical advice.</p>
            </aside>
          </section>
        </>
      )}

      <p className="water-disclaimer">
        Health guidance is general information, not a laboratory certification or medical diagnosis.
        Water standards depend on the intended use and the applicable local requirements. Missing
        measurements are not treated as zero, and no safety rating is assigned from incomplete data.
      </p>

      {activeParameter && location && (
        <div className="water-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setActiveParameter(null);
        }}>
          <section className="water-parameter-modal" role="dialog" aria-modal="true" aria-labelledby="water-modal-title">
            <button
              type="button"
              className="water-modal-close"
              aria-label="Close parameter information"
              onClick={() => setActiveParameter(null)}
            >
              ×
            </button>
            <span className="water-panel-label">PARAMETER INFORMATION</span>
            <h2 id="water-modal-title">{activeParameter.label}</h2>
            <div className="water-modal-reading">
              <span>Recorded value</span>
              <strong>{formatReading(location[activeParameter.key], activeParameter.unit)}</strong>
            </div>
            <h3>What does it measure?</h3>
            <p>{activeParameter.meaning}</p>
            <h3>Why does it matter for health?</h3>
            <p>{activeParameter.health}</p>
            <h3>What can you do?</h3>
            <p>{activeParameter.action}</p>
          </section>
        </div>
      )}
    </main>
  );
}

export default Water;
