import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import os from "os";
import authRoutes from "./routes/authRoutes";
import documentRoutes from "./routes/documentRoutes";
import employmentRoutes from "./routes/employmentRoutes";
import adminRoutes from "./routes/adminRoutes";
import visaRoutes from "./routes/visaRoutes";
import embassyRoutes from "./routes/embassyRoutes";
import appointmentRoutes from "./routes/appointmentRoutes";
import biometricsRoutes from "./routes/biometricsRoutes";
import logger from "./utils/logger";

dotenv.config();

const app = express();
// Use port 3001 to avoid conflict with macOS AirPlay on port 5000
const PORT = Number(process.env.PORT) || 3001;

// Middleware - CORS configuration
// In development, allow all origins. In production, use specific origin from env
const corsOptions = {
  origin:
    process.env.NODE_ENV === "production"
      ? process.env.FRONTEND_URL || "http://localhost:5173"
      : true, // Allow all origins in development
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  optionsSuccessStatus: 204,
};

// Enable CORS for all routes (handles preflight requests automatically)
app.use(cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/employment", employmentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/visa", visaRoutes);
app.use("/api/embassy", embassyRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/biometrics", biometricsRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Ocean Gate API is running" });
});

// Error handling middleware
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    logger.error("Error:", err);
    res.status(err.status || 500).json({
      error: err.message || "Internal server error",
    });
  }
);

// Function to get local IP address
function getLocalIPAddress(): string[] {
  const interfaces = os.networkInterfaces();
  const addresses: string[] = [];

  for (const name of Object.keys(interfaces)) {
    const networkInterface = interfaces[name];
    if (networkInterface) {
      for (const iface of networkInterface) {
        // Skip internal (loopback) and non-IPv4 addresses
        if (iface.family === "IPv4" && !iface.internal) {
          addresses.push(iface.address);
        }
      }
    }
  }

  return addresses.length > 0 ? addresses : ["localhost"];
}

app.listen(PORT, "0.0.0.0", () => {
  const localIPs = getLocalIPAddress();

  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
  logger.info(`Server accessible via:`);
  logger.info(`  - Local:    http://localhost:${PORT}`);
  if (localIPs.length > 0 && localIPs[0] !== "localhost") {
    localIPs.forEach((ip) => {
      logger.info(`  - Network:  http://${ip}:${PORT}`);
    });
  }
  logger.info(`  - All IPs:  http://0.0.0.0:${PORT}`);
});
