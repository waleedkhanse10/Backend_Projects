import { Order } from "../models/order.model.js"
import { Cart } from "../models/cart.model.js"
import { Product } from "../models/product.model.js"
import { ApiError } from "../utils/apiError.js"
import { asyncHandler } from "../utils/asyncHandler.js"
import mongoose from "mongoose"

const createOrder = asyncHandler(async (req, res) => {
    const { shippingAddress } = req.body
    const address = shippingAddress?.address
    const city = shippingAddress?.city
    const phone = shippingAddress?.phone

    if ([address, city, phone].some((field) => !field || String(field).trim() === "")) {
        throw new ApiError(400, "shippingAddress with address, city and phone is required")
    }

    const cart = await Cart.findOne({ user: req.user._id })

    if (!cart || cart.items.length === 0) {
        throw new ApiError(400, "Cart is empty")
    }

    const orderItems = []
    let totalPrice = 0

    for (const item of cart.items) {
        const product = await Product.findById(item.product)

        if (!product) {
            throw new ApiError(400, "A product in your cart is no longer available")
        }

        if (item.quantity > product.stock) {
            throw new ApiError(400, `Only ${product.stock} ${product.name} available`)
        }

        orderItems.push({
            product: product._id,
            name: product.name,
            price: product.price,
            quantity: item.quantity
        })

        totalPrice += product.price * item.quantity
    }

    const order = await Order.create({
        user: req.user._id,
        items: orderItems,
        totalPrice,
        shippingAddress: { address, city, phone }
    })

    for (const item of orderItems) {
        await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: -item.quantity } }
        )
    }

    cart.items = []
    await cart.save()

    return res.status(201).json({
        success: true,
        message: "Order placed successfully",
        data: order
    })
})

const cancelOrder = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(400, "Invalid order id")
    }

    const order = await Order.findById(id)

    if (!order) {
        throw new ApiError(404, "Order not found")
    }

    const isUserAuthorized = order.user.toString() === req.user._id.toString()

    if (!isUserAuthorized) {
        throw new ApiError(403, 'Not authorized')
    }

    if (order.status !== "pending") {
        throw new ApiError(400, "Only pending orders can be cancelled")
    }

    const cancelledOrder = await Order.findOneAndUpdate(
        { _id: id, status: "pending" },
        { status: "cancelled" },
        { returnDocument: "after" }
    )

    if (!cancelledOrder) {
        throw new ApiError(400, "Only pending orders can be cancelled")
    }

    for (const item of cancelledOrder.items) {
        await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } }
        )
    }

    return res.status(200).json({
        success: true,
        message: "Order cancelled successfully",
        data: cancelledOrder
    })
})

const getMyOrders = asyncHandler(async (req, res) => {
    const orders = await Order.find(
        {
            user: req.user._id
        }
    )
        .sort(
            {
                createdAt: -1
            }
        )

    return res.status(200).json({
        success: true,
        message: "Orders fetched successfully",
        data: orders
    })
})

const getOrderById = asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(400, "Invalid order id")
    }

    const order = await Order.findById(id);

    if (!order) {
        throw new ApiError(404, "Order not found")
    }

    const isOwner = order.user.toString() === req.user._id.toString()
    const isAdminUser = req.user.role === 'admin'

    if (!isOwner && !isAdminUser) {
        throw new ApiError(403, "Not authorized")
    }

    return res.status(200).json({
        success: true,
        message: "Order fetched successfully",
        data: order
    })
})

const getAllOrders = asyncHandler(async (req, res) => {
    const status = String(req.query.status || "");
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const validStatuses = ["pending", "shipped", "delivered", "cancelled"]

    if (status && !validStatuses.includes(status)) {
        throw new ApiError(400, "Invalid status")
    }

    const filter = {}

    if (status) {
        filter.status = status
    }

    const total = await Order.countDocuments(filter)

    const orders = await Order.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)

    const totalPages = Math.ceil(total / limit)

    return res.status(200).json({
        success: true,
        message: "Orders fetched successfully",
        page,
        limit,
        total,
        totalPages,
        data: orders
    })
})

const updateOrderStatus = asyncHandler(async (req, res) => {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(400, "Invalid order id")
    }

    const status = String(req.body.status || "")
    const validStatuses = ["pending", "shipped", "delivered", "cancelled"]

    if (!validStatuses.includes(status)) {
        throw new ApiError(400, "Invalid status")
    }

    const order = await Order.findById(id)

    if (!order) {
        throw new ApiError(404, "Order not found")
    }

    if (order.status === "cancelled" || order.status === "delivered") {
        throw new ApiError(400, "Cannot change a cancelled or delivered order")
    }

    if (status === "cancelled") {
        throw new ApiError(400, "Use the cancel endpoint")
    }

    order.status = status
    await order.save()

    return res.status(200).json({
        success: true,
        message: "Order status updated successfully",
        data: order
    })
})

export {
    createOrder,
    cancelOrder,
    getMyOrders,
    getOrderById,
    getAllOrders,
    updateOrderStatus
}