// scripts/createAdmin.js - run once: node scripts/createAdmin.js
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("../models/Admin");

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    try {
      const existing = await Admin.findOne({ email: "admin@example.com" });
      if (existing) {
        console.log("Admin already exists!");
        process.exit(0);
      }

      const salt = await bcrypt.genSalt(10);
      const hashed = await bcrypt.hash("Larry123", salt); // ← change this password

      await Admin.create({
        email: "larrydaniel@gmail.com",
        password: hashed,
      });

      console.log("Admin user created successfully!");
      console.log("Email: admin@example.com");
      console.log("Password: admin123 (change immediately!)");
    } catch (err) {
      console.error("Failed to create admin:", err);
    } finally {
      process.exit(0);
    }
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  });
