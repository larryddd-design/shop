// routes/products.js
const express = require("express");
const {
  getProducts,
  createProduct,
  deleteProduct,
  // updateProduct, // ← remove if not used; keep if you move the handler to controller
} = require("../controllers/productController");
const upload = require("../middleware/upload");
const auth = require("../middleware/auth");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");
const Product = require("../models/Product");

const router = express.Router();

// Public routes
router.get("/", getProducts);

// Admin protected routes
router.post(
  "/",
  auth,
  upload.array("images", 5), // up to 5 images
  createProduct,
);

router.delete("/:id", auth, deleteProduct);

// Update product (cleaned & improved)
router.put("/:id", auth, upload.array("images", 5), async (req, res) => {
  try {
    console.log(`Updating product ${req.params.id}`);
    console.log("Body:", req.body);
    console.log("Files:", req.files?.length || 0, "new images");

    const { name, description, price, category, variants } = req.body;

    // Find existing product
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ msg: "Product not found" });
    }

    // Build update object
    const updateData = {};
    if (name) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (price) updateData.price = Number(price);
    if (category) updateData.category = category;

    // Parse variants if provided
    if (variants) {
      try {
        const parsed = JSON.parse(variants);
        updateData.variants = parsed.map((v) => ({
          size: v.size?.trim() || "",
          color: v.color?.trim() || "",
          stock: Number(v.stock) || 0,
        }));
      } catch (parseErr) {
        console.warn("Invalid variants JSON on update:", parseErr);
      }
    }

    // Handle new images
    if (req.files && req.files.length > 0) {
      console.log(`Uploading ${req.files.length} new images...`);
      const newUrls = await Promise.all(
        req.files.map(async (file) => {
          const result = await cloudinary.uploader.upload(file.path, {
            folder: "shop-products",
            resource_type: "image",
          });
          fs.unlinkSync(file.path); // cleanup
          return result.secure_url;
        }),
      );

      // Option 1: Append new images (current behavior)
      updateData.$push = { images: { $each: newUrls } };

      // Option 2: Replace all images (uncomment if preferred)
      // updateData.images = newUrls;

      console.log("New images added:", newUrls);
    }

    // Apply update
    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true },
    );

    res.json(updatedProduct);
  } catch (err) {
    console.error("Update product error:", err);

    // Cleanup temp files on error
    if (req.files) {
      req.files.forEach((file) => {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      });
    }

    res.status(500).json({ msg: "Server error during update" });
  }
});

module.exports = router;
