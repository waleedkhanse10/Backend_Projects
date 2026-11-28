import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middleware.js";
import { getCart, addToCart, updateCartItem, removeCartItem, clearCart } from "../controllers/cart.controller.js"

const router = Router()
router.use(verifyJwt)

router.post('/items', addToCart)
router.get('/', getCart)
router.patch('/items/:productId', updateCartItem)
router.delete('/items/:productId', removeCartItem)
router.delete('/', clearCart)

export default router

