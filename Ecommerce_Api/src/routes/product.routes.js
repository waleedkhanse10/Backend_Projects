import { Router } from "express";
import { createProduct, getProducts, getProductById, deleteProduct, updateProduct, updateProductImage } from "../controllers/product.controller.js"
import { verifyJwt } from "../middlewares/auth.middleware.js";
import { isAdmin } from "../middlewares/role.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router()

router.post("/", verifyJwt, isAdmin, createProduct)
router.get("/", getProducts)
router.get("/:id", getProductById)
router.patch("/:id", verifyJwt, isAdmin, updateProduct)
router.patch("/:id/image", verifyJwt, isAdmin, upload.single("image"), updateProductImage)
router.delete("/:id", verifyJwt, isAdmin, deleteProduct)

export default router