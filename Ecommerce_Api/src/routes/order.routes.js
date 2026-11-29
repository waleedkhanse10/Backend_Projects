import { Router } from "express";
import { verifyJwt } from "../middlewares/auth.middleware.js";
import { cancelOrder, createOrder, getMyOrders, getOrderById, getAllOrders, updateOrderStatus } from "../controllers/order.controller.js"
import { isAdmin } from "../middlewares/role.middleware.js";

const router = Router()

router.use(verifyJwt)

router.post("/", createOrder)
router.get('/', isAdmin, getAllOrders)
router.patch("/:id/cancel", cancelOrder)
router.get("/my", getMyOrders)
router.get("/:id", getOrderById)
router.patch('/:id/status', isAdmin, updateOrderStatus)

export default router