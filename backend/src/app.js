import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import userRouter from "./routes/user.routes.js";
import habitRouter from "./routes/habit.routes.js";
import habitLogRouter from "./routes/habitLog.routes.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import analyticsRouter from "./routes/analytics.routes.js";
import aiRouter from "./routes/ai.routes.js";

const app = express();

// CORS CONFIGURATION
// CORS_ORIGIN can hold several origins separated by commas.
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow tools without an Origin header (Postman, curl) and listed origins
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));

// GLOBAL MIDDLEWARE
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());

// HEALTH CHECK
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({ success: true, message: "OK" });
});

// API ROUTES
app.use("/api/v1/users", userRouter);
app.use("/api/v1/habits", habitRouter);
app.use("/api/v1/habit-logs", habitLogRouter);
app.use("/api/v1/dashboard", dashboardRouter);
app.use("/api/v1/analytics", analyticsRouter);
app.use("/api/v1/ai", aiRouter);

// 404 HANDLER
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Turns library errors into clean client errors
const resolveError = (err) => {
  // Mongoose: schema validation failed
  if (err?.name === "ValidationError" && err.errors) {
    const messages = Object.values(err.errors).map((e) => e.message);

    return {
      statusCode: 400,
      message: messages[0] || "Validation failed",
      errors: messages,
    };
  }

  // Mongoose: malformed id or value
  if (err?.name === "CastError") {
    return { statusCode: 400, message: `Invalid ${err.path || "value"}` };
  }

  // MongoDB: unique index violated
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "value";

    return { statusCode: 409, message: `That ${field} is already in use` };
  }

  // JWT problems
  if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
    return { statusCode: 401, message: "Invalid or expired token" };
  }

  // Multer: file too large, too many files, ...
  if (err?.name === "MulterError") {
    return {
      statusCode: 400,
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "Avatar must be 2 MB or smaller"
          : err.message,
    };
  }

  // Malformed JSON body
  if (err?.type === "entity.parse.failed") {
    return { statusCode: 400, message: "Request body is not valid JSON" };
  }

  return null;
};

// GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
  const resolved = resolveError(err);

  const statusCode =
    resolved?.statusCode || err.statusCode || err.status || 500;

  // Never leak internal error details for unexpected server errors
  const isUnexpected = statusCode >= 500 && !err.statusCode;

  if (isUnexpected) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message: isUnexpected
      ? "Internal Server Error"
      : resolved?.message || err.message || "Internal Server Error",
    errors: resolved?.errors || err.errors || [],
  });
});

export { app };
