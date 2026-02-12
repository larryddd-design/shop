const Product = require("../models/Product");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");

exports.getProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error("Get products error:", err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.createProduct = async (req, res) => {
  console.log("Received create product request");
  console.log("Body:", req.body);
  console.log(
    "Files:",
    req.files ? req.files.map((f) => f.originalname) : "No files",
  );

  const { name, description, price, category, variants } = req.body;

  // Validation
  if (!name || !price || !category) {
    return res
      .status(400)
      .json({ msg: "Name, price and category are required" });
  }

  try {
    let imageUrls = [];

    // Handle multiple image uploads
    if (req.files && req.files.length > 0) {
      console.log(`Uploading ${req.files.length} images to Cloudinary...`);
      const uploadPromises = req.files.map(async (file) => {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "shop-products",
          resource_type: "image",
        });
        fs.unlinkSync(file.path); // Clean up temp file
        return result.secure_url;
      });

      imageUrls = await Promise.all(uploadPromises);
      console.log("Cloudinary upload success:", imageUrls);
    }

    // Parse variants if sent (frontend sends as JSON string)
    let parsedVariants = [];
    if (variants) {
      try {
        parsedVariants = JSON.parse(variants);
        // Basic validation
        parsedVariants = parsedVariants.map((v) => ({
          size: v.size?.trim() || "",
          color: v.color?.trim() || "",
          stock: Number(v.stock) || 0,
        }));
      } catch (parseErr) {
        console.warn("Invalid variants JSON:", parseErr);
      }
    }

    const product = new Product({
      name: name.trim(),
      description: description?.trim() || "",
      price: Number(price),
      category,
      images: imageUrls, // ← Now an array
      variants: parsedVariants, // ← Array of variant objects
    });

    await product.save();
    console.log("Product created:", product._id);
    res.status(201).json(product);
  } catch (err) {
    console.error("Create product error:", err);
    // Clean up any uploaded files on error
    if (req.files) {
      req.files.forEach((file) => {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      });
    }
    res.status(500).json({ msg: "Server error during product creation" });
  }
};

exports.updateProduct = async (req, res) => {
  const { id } = req.params;
  console.log(`Updating product ${id}`);
  console.log("Body:", req.body);
  console.log("Files:", req.files ? req.files.length : "No new files");

  try {
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ msg: "Product not found" });
    }

    const { name, description, price, category, variants } = req.body;

    // Update basic fields if provided
    if (name) product.name = name.trim();
    if (description !== undefined) product.description = description.trim();
    if (price) product.price = Number(price);
    if (category) product.category = category;

    // Parse and update variants
    if (variants) {
      try {
        const parsed = JSON.parse(variants);
        product.variants = parsed.map((v) => ({
          size: v.size?.trim() || "",
          color: v.color?.trim() || "",
          stock: Number(v.stock) || 0,
        }));
      } catch (e) {
        console.warn("Invalid variants JSON on update:", e);
      }
    }

    // Handle new images (append or replace)
    if (req.files && req.files.length > 0) {
      console.log(`Uploading ${req.files.length} new images...`);
      const newUrls = await Promise.all(
        req.files.map(async (file) => {
          const result = await cloudinary.uploader.upload(file.path, {
            folder: "shop-products",
          });
          fs.unlinkSync(file.path);
          return result.secure_url;
        }),
      );
      // Append new images (or you can replace: product.images = newUrls)
      product.images = [...product.images, ...newUrls];
      console.log("New images added:", newUrls);
    }

    await product.save();
    console.log("Product updated:", product._id);
    res.json(product);
  } catch (err) {
    console.error("Update product error:", err);
    if (req.files) {
      req.files.forEach((file) => {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      });
    }
    res.status(500).json({ msg: "Server error during update" });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ msg: "Product not found" });
    }

    // Optional: Delete images from Cloudinary
    // if (product.images?.length > 0) {
    //   await Promise.all(
    //     product.images.map(url => {
    //       const publicId = url.split('/').pop().split('.')[0];
    //       return cloudinary.uploader.destroy(`shop-products/${publicId}`);
    //     })
    //   );
    // }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ msg: "Product deleted successfully" });
  } catch (err) {
    console.error("Delete product error:", err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ msg: "Product not found" });
    }
    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};
