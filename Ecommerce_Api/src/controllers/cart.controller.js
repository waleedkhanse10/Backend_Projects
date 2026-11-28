import mongoose from "mongoose";
import { Cart } from "../models/cart.model.js";
import { Product } from "../models/product.model.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getCart = asyncHandler(async (req, res) => {
    const userId = req.user._id

    const cart = await Cart.findOne({ user: userId })
        .populate("items.product")

    if (!cart) {
        return res.status(200).json({
            success: true,
            message: "Cart fetched successfully",
            data: {
                items: [],
                total: 0
            }
        })
    }

    const validItems = cart.items.filter((item) => item.product)

    const total = Math.round(
        validItems.reduce(
            (sum, item) => sum + item.product.price * item.quantity,
            0
        ) * 100
    ) / 100

    return res.status(200).json({
        success: true,
        message: "Cart fetched successfully",
        data: {
            items: validItems,
            total
        }
    })
})

const addToCart = asyncHandler(async (req, res) => {
    const { productId } = req.body
    const quantity = Number(req.body.quantity)

    if (!mongoose.isValidObjectId(productId)) {
        throw new ApiError(400, "Invalid product id")
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        throw new ApiError(400, "Quantity must be a whole number of at least 1")
    }

    const product = await Product.findById(productId)

    if (!product) {
        throw new ApiError(404, "Product not found")
    }

    let cart = await Cart.findOne({ user: req.user._id })

    if (!cart) {
        cart = new Cart({ user: req.user._id, items: [] })
    }

    const existing = cart.items.find(
        (item) => item.product.toString() === productId.toString()
    )

    const newQty = (existing ? existing.quantity : 0) + quantity

    if (newQty > product.stock) {
        throw new ApiError(400, `Only ${product.stock} item(s) available in stock`)
    }

    if (existing) {
        existing.quantity = newQty
    } else {
        cart.items.push({
            product: productId,
            quantity
        })
    }

    await cart.save()
    await cart.populate("items.product")

    return res.status(200).json({
        success: true,
        message: "Item added to cart successfully",
        data: {
            cart
        }
    })
})

const updateCartItem = asyncHandler(async (req, res) => {
    const { productId } = req.params
    const quantity = Number(req.body.quantity)

    if (!mongoose.isValidObjectId(productId)) {
        throw new ApiError(400, "invalid product id")
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        throw new ApiError(400, "Quantity must be a whole number of at least 1")
    }

    const cart = await Cart.findOne({
        user: req.user._id
    })

    if (!cart) {
        throw new ApiError(404, 'cart not found')
    }

    const item = cart.items.find((item) => item.product.toString() === productId.toString())

    if (!item) {
        throw new ApiError(404, 'item not found in cart')
    }

    const product = await Product.findById(productId)

    if (!product) {
        throw new ApiError(404, 'product not found')
    }

    if (quantity > product.stock) {
        throw new ApiError(400, `Only ${product.stock} item(s) available in stock`)
    }

    item.quantity = quantity;

    await cart.save()

    return res.status(200).json({
        success: true,
        message: "item updated successfully",
        data: item
    })
})

const removeCartItem = asyncHandler(async (req, res) => {
    const { productId } = req.params

    if (!mongoose.isValidObjectId(productId)) {
        throw new ApiError(400, "invalid product id")
    }

    const cart = await Cart.findOne({
        user: req.user._id
    })

    if (!cart) {
        throw new ApiError(404, 'Cart not found')
    }

    const item = cart.items.find((item) => item.product.toString() === productId)

    if (!item) {
        throw new ApiError(404, 'item not found in cart')
    }

    cart.items = cart.items.filter((item) => item.product.toString() !== productId)

    await cart.save()

    await cart.populate("items.product")

    return res.status(200).json({
        success: true,
        message: "item deleted successfully",
        data: {
            cart: cart
        }
    })
})

const clearCart = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({
        user: req.user._id
    })

    if (!cart) {
        return res.status(200).json({
            success: true,
            message: 'Cart is already empty',
            data: { cart: { items: [] } }
        })
    }

    cart.items = [];

    await cart.save()

    return res.status(200).json({
        success: true,
        message: "Cart cleared successfully",
        data: {
            cart
        }
    })
})


export {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart
}