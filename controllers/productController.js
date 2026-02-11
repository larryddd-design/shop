const Product = require("../models/Product");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");

exports.getProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.createProduct = async (req, res) => {
  console.log("Received upload request"); // <--- add
  console.log("Body:", req.body); // <--- add
  console.log("File:", req.file ? req.file.originalname : "No file"); // <--- add

  const { name, description, price, category } = req.body;

  if (!name || !price || !category) {
    return res.status(400).json({ msg: "Name, price and category required" });
  }

  try {
    let imageUrl = "";
    if (req.file) {
      console.log("Uploading to Cloudinary..."); // <--- add
      const result = await cloudinary.uploader.upload(req.file.path);
      imageUrl = result.secure_url;
      fs.unlinkSync(req.file.path);
      console.log("Cloudinary success:", imageUrl); // <--- add
    }

    const product = new Product({
      name,
      description,
      price: Number(price),
      category,
      image: imageUrl,
    });

    await product.save();
    res.status(201).json(product);
  } catch (err) {
    console.error("Upload error:", err); // <--- add
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ msg: "Server error during upload" });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ msg: "Product not found" });
    }

    // Optional: delete from Cloudinary if you have public_id saved
    // await cloudinary.uploader.destroy(product.public_id);

    await Product.findByIdAndDelete(req.params.id);
    res.json({ msg: "Product deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
};
