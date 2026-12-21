
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";

import airRoutes from "./src/routes/airRoutes.js";
import waterRoutes from "./src/routes/waterRoutes.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Server health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EcoSentinel Backend is running!",
  });
});

// API routes
app.use("/api/air", airRoutes);
app.use("/api/water", waterRoutes);

// Handle invalid routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.listen(port, () => {
  console.log(`EcoSentinel server running on port ${port}`);
});

export default app;
