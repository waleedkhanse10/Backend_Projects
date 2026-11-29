import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middleware.js";
import { cancelOrder, createOrder } from "../controllers/order.controller.js"

const router = Router()

router.use(verifyJwt)

router.post("/", createOrder)
router.patch("/:id/cancel", cancelOrder)

export default router