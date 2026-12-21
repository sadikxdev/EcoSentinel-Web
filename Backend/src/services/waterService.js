
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const waterDataPath = path.join(__dirname, "../Data/Water.json");
const waterDoPath = path.join(__dirname, "../Data/WaterDo.json");
const waterDontPath = path.join(__dirname, "../Data/WaterDont.json");

const readJson = async (filePath) => {
  const content = await fs.readFile(filePath, "utf-8");
  return JSON.parse(content);
};

const validNumber = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return false;
  }

  return Number.isFinite(Number(value));
};

const clamp = (value, min = 0, max = 100) =>
  Math.min(max, Math.max(min, value));

// All parameters used by EcoSentinel.
// Limits are project screening references, not an official
// CPCB scoring formula or universal surface-water standard.

const parameterLimits = {
  ph: {
    name: "pH",
    type: "range",
    min: 6.5,
    max: 8.5
  },

  dissolvedOxygen: {
    name: "Dissolved Oxygen",
    type: "minimum",
    min: 6
  },

  tds: {
    name: "Total Dissolved Solids",
    type: "maximum",
    max: 500
  },

  chloride: {
    name: "Chloride",
    type: "maximum",
    max: 250
  },

  nitrateNitrogen: {
    name: "Nitrate Nitrogen",
    type: "maximum",
    max: 10
  },

  totalHardness: {
    name: "Total Hardness",
    type: "maximum",
    max: 200
  },

  calciumHardness: {
    name: "Calcium Hardness",
    type: "maximum",
    max: 75
  },

  magnesiumHardness: {
    name: "Magnesium Hardness",
    type: "maximum",
    max: 30
  },

  iron: {
    name: "Iron",
    type: "maximum",
    max: 0.3
  },

  cadmium: {
    name: "Cadmium",
    type: "maximum",
    max: 0.003
  },

  chromium: {
    name: "Chromium",
    type: "maximum",
    max: 0.05
  },

  lead: {
    name: "Lead",
    type: "maximum",
    max: 0.01
  },

  mercury: {
    name: "Mercury",
    type: "maximum",
    max: 0.001
  },

  zinc: {
    name: "Zinc",
    type: "maximum",
    max: 5
  }
};

// pH scoring

const scorePh = (value) => {
  const ph = Number(value);

  if (ph < 0 || ph > 14) return null;

  if (ph >= 6.5 && ph <= 8.5) {
    return 100;
  }

  const deviation =
    ph < 6.5 ? 6.5 - ph : ph - 8.5;

  return clamp(100 - deviation * 40);
};

// Dissolved oxygen scoring

const scoreDissolvedOxygen = (value) => {
  const oxygen = Number(value);

  if (oxygen < 0) return null;

  if (oxygen >= 6) return 100;

  if (oxygen >= 5) {
    return 80 + (oxygen - 5) * 20;
  }

  if (oxygen >= 4) {
    return 50 + (oxygen - 4) * 30;
  }

  return clamp((oxygen / 4) * 50);
};

// Parameters where lower values are preferred.
// Score decreases progressively above the reference limit.

const scoreMaximumParameter = (value, limit) => {
  const reading = Number(value);

  if (reading < 0 || limit <= 0) return null;

  if (reading <= limit) return 100;

  const excessRatio = (reading - limit) / limit;

  return clamp(100 - excessRatio * 50);
};

// Calculate an individual parameter score.

const calculateParameterScore = (key, value) => {
  const config = parameterLimits[key];

  if (!config || !validNumber(value)) {
    return null;
  }

  const reading = Number(value);

  if (config.type === "range") {
    return scorePh(reading);
  }

  if (config.type === "minimum") {
    return scoreDissolvedOxygen(reading);
  }

  if (config.type === "maximum") {
    return scoreMaximumParameter(
      reading,
      config.max
    );
  }

  return null;
};

// Calculate EcoSentinel score using every available parameter.

const getScoreDetails = (record) => {
  const scoreDetails = {};
  const availableIndicators = [];

  let totalScore = 0;
  let parameterCount = 0;

  for (const [key, config] of Object.entries(parameterLimits)) {
    const value = record[key];

    // Ignore missing values.
    if (!validNumber(value)) {
      continue;
    }

    const individualScore = calculateParameterScore(
      key,
      value
    );

    // Ignore invalid readings.
    if (
      individualScore === null ||
      !Number.isFinite(individualScore)
    ) {
      continue;
    }

    const roundedScore = Number(
      individualScore.toFixed(2)
    );

    scoreDetails[key] = {
      name: config.name,
      value: Number(value),
      score: roundedScore
    };

    availableIndicators.push(config.name);

    totalScore += individualScore;
    parameterCount++;
  }

  // No valid parameters available.

  if (parameterCount === 0) {
    return {
      score: null,
      status: "INSUFFICIENT DATA",
      confidence: "NO DATA",
      availableIndicators: [],
      parameterCount: 0,
      scoreDetails: {},
      scoringMethod: "No valid readings available."
    };
  }

  // Equal-weight average of available parameter scores.

  const score = Math.round(
    totalScore / parameterCount
  );

  let status;

  if (score >= 81) {
    status = "GOOD";
  } else if (score >= 61) {
    status = "MODERATE";
  } else if (score >= 41) {
    status = "POOR";
  } else if (score >= 21) {
    status = "VERY POOR";
  } else {
    status = "CRITICAL";
  }

  // Confidence describes data coverage, not statistical certainty.

  let confidence;

  if (parameterCount >= 10) {
    confidence = "HIGH";
  } else if (parameterCount >= 6) {
    confidence = "MEDIUM";
  } else {
    confidence = "LIMITED";
  }

  return {
    score,
    status,
    confidence,
    availableIndicators,
    parameterCount,
    scoreDetails,

    scoringMethod:
      "Equal-weight average of all valid available parameter scores. Missing readings are excluded.",

    formula:
      "EcoSentinel Score = Sum of available parameter scores / Number of available parameters"
  };
};

// Find matching recommendation range.

const findScoreRange = (ranges, score) => {
  if (!Array.isArray(ranges)) {
    return undefined;
  }

  return ranges.find(
    (item) => score >= item.min && score <= item.max
  );
};

// Build recommendations.

const buildRecommendations = (
  scoreDetails,
  doJson,
  dontJson
) => {
  if (scoreDetails.score === null) {
    return {
      label: "INSUFFICIENT DATA",

      summary:
        "No valid water-quality readings are available to calculate the EcoSentinel Score.",

      do: [
        "Collect valid water-quality measurements.",
        "Arrange broader surface-water testing.",
        "Check the availability of the recorded parameters."
      ],

      avoid: [
        "Do not treat missing readings as zero.",
        "Do not assume the water is safe.",
        "Do not make water-use decisions without adequate testing."
      ]
    };
  }

  // Your JSON files use an object containing a ranges array.

  const doRanges = Array.isArray(doJson)
    ? doJson
    : doJson?.ranges;

  const dontRanges = Array.isArray(dontJson)
    ? dontJson
    : dontJson?.ranges;

  const doRange = findScoreRange(
    doRanges,
    scoreDetails.score
  );

  const dontRange = findScoreRange(
    dontRanges,
    scoreDetails.score
  );

  if (!doRange || !dontRange) {
    throw new Error(
      `No recommendation range found for score ${scoreDetails.score}. Check WaterDo.json and WaterDont.json.`
    );
  }

  return {
    label: doRange.label,
    summary: doRange.summary,
    do: doRange.do,
    avoid: dontRange.dont,

    scoreRange: {
      min: doRange.min,
      max: doRange.max
    }
  };
};

// Fetch and process water-quality data.

export const fetchWaterQuality = async (search) => {
  const [
    waterData,
    doJson,
    dontJson
  ] = await Promise.all([
    readJson(waterDataPath),
    readJson(waterDoPath),
    readJson(waterDontPath)
  ]);

  const searchTerm = search.trim().toLowerCase();

  const filtered = waterData.filter((item) =>
    [item.station, item.district].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(searchTerm)
    )
  );

  return filtered.map((record) => {
    const scoreData = getScoreDetails(record);

    const recommendations = buildRecommendations(
      scoreData,
      doJson,
      dontJson
    );

    return {
      ...record,

      score: scoreData.score,
      status: scoreData.status,
      confidence: scoreData.confidence,

      availableIndicators: scoreData.availableIndicators,
      parameterCount: scoreData.parameterCount,

      scoreDetails: scoreData.scoreDetails,
      scoringMethod: scoreData.scoringMethod,
      formula: scoreData.formula,

      recommendations
    };
  });
};
