// src/models/Product.js
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  category: {
    type: String,
    required: true,
    enum: ["Clothing", "Car Parts", "Electronics", "Accessories", "Other"],
  },
  images: {
    type: [String], // Array of image URLs (e.g. Cloudinary secure_url)
    default: [],
  },
  variants: [
    {
      size: {
        type: String,
        trim: true,
      },
      color: {
        type: String,
        trim: true,
      },
      stock: {
        type: Number,
        min: 0,
        default: 0,
      },
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Product", productSchema);
