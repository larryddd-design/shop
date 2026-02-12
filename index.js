// index.js (or server.js) - Main entry point
require("dotenv").config(); // Load .env variables first

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const app = express();

// ────────────────────────────────────────────────
// Middleware
// ────────────────────────────────────────────────

// CORS - restrict origins properly
app.use(
  cors({
    origin: [
      "http://localhost:3000", // React dev
      "http://localhost:5173", // Vite dev
      "https://shoppiify.netlify.app", // your Netlify frontend
      // Add more production domains later if needed
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-auth-token", "Authorization"],
    credentials: true,
  }),
);

// JSON & URL-encoded body parsers (increased limit for images/uploads)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Serve uploaded files publicly (useful for debugging or before Cloudinary)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ────────────────────────────────────────────────
// Routes
// ────────────────────────────────────────────────
app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/messages", require("./routes/messages"));
app.use("/api/orders", require("./routes/orders"));

// Test route
app.get("/", (req, res) => {
  res.send("Marketplace Backend Running 🚀");
});

// 404 Catch-all - MUST be after all other routes (no path = safe)
// This replaces any problematic * or /* routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler - absolute last middleware
app.use((err, req, res, next) => {
  console.error("Global server error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// ────────────────────────────────────────────────
// MongoDB Connection
// ────────────────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected ✅"))
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1); // Exit if DB fails (useful on Render/Netlify)
  });

// ────────────────────────────────────────────────
// Start Server
// ────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown (important for Render, Heroku, etc.)
process.on("SIGTERM", () => {
  console.log("SIGTERM received. Shutting down gracefully...");
  server.close(() => {
    console.log("HTTP server closed");
    mongoose.connection.close(false, () => {
      console.log("MongoDB connection closed");
      process.exit(0);
    });
  });
});
