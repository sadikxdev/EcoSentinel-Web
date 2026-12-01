
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const waterDataPath = path.join(__dirname, "../Data/Water.json");

export const fetchWaterQuality = async (search) => {
  const fileData = await fs.readFile(waterDataPath, "utf-8");
  const waterData = JSON.parse(fileData);

  const searchTerm = search.trim().toLowerCase();

  return waterData.filter((item) =>
    [item.station, item.district].some((value) =>
      (value || "").toLowerCase().includes(searchTerm)
    )
  );
};
