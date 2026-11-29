import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middleware.js";
import { cancelOrder, createOrder, getMyOrders, getOrderById } from "../controllers/order.controller.js"

const router = Router()

router.use(verifyJwt)

router.post("/", createOrder)
router.patch("/:id/cancel", cancelOrder)
router.get("/my", getMyOrders)
router.get("/:id", getOrderById)

export default router