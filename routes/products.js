const express = require("express");
const {
  getProducts,
  createProduct,
  deleteProduct,
} = require("../controllers/productController");
const upload = require("../middleware/upload");
const auth = require("../middleware/auth");

const router = express.Router();

// Public
router.get("/", getProducts);

// Admin protected
router.post("/", auth, upload.single("image"), createProduct);
router.delete("/:id", auth, deleteProduct);
router.put("/:id", auth, upload.single("image"), async (req, res) => {
  const { name, description, price, category } = req.body;
  let update = { name, description, price: Number(price), category };

  if (req.file) {
    const result = await cloudinary.uploader.upload(req.file.path);
    update.image = result.secure_url;
    fs.unlinkSync(req.file.path);
  }

  const product = await Product.findByIdAndUpdate(req.params.id, update, {
    new: true,
  });
  res.json(product);
});

router.put("/:id", auth, upload.single("image"), async (req, res) => {
  try {
    const { name, description, price, category } = req.body;
    let updateData = { name, description, price: Number(price), category };

    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path);
      updateData.image = result.secure_url;
      fs.unlinkSync(req.file.path); // cleanup
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({ msg: "Product not found" });
    }

    res.json(updatedProduct);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
