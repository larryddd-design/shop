// models/Order.js
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true, // optional: normalize emails
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    method: {
      type: String,
      required: true,
      enum: ["paypal", "venmo", "cashapp", "applepay"],
    },
    items: {
      type: Array,
      required: true,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    proof: {
      type: String, // Cloudinary secure_url
    },
    status: {
      type: String,
      enum: ["Pending", "Paid", "Shipped", "Completed", "Cancelled"],
      default: "Pending",
      required: true, // ← added this
    },
  },
  {
    timestamps: true, // ← auto adds createdAt & updatedAt
  },
);

module.exports = mongoose.model("Order", orderSchema);
