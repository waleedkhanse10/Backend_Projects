# Ecommerce API

A REST API for an online store where users can register, browse products, add them to a cart and place orders. Admins manage products and orders. Built with Node.js, Express and MongoDB (Mongoose), with access and refresh token authentication, roles, pagination, search and image upload.

## Features

- User registration and login with access and refresh tokens (stored in httpOnly cookies)
- Passwords hashed with bcrypt (inside a Mongoose pre("save") hook)
- Logout (clears cookies and removes the refresh token from the database)
- Roles: user and admin (the role can never be set from the request body)
- Full CRUD for products, only admins can create, update or delete (otherwise 403)
- Pagination, search (by name) and filters (category, min and max price) on products
- Product image upload with Multer and Cloudinary (jpeg, png, webp, max 2MB)
- Cart for every user: stock check, the same product increases the quantity, total is calculated on the server
- Orders created from the cart, with a price snapshot (name and price are copied into the order)
- Stock is reduced when an order is placed and restored when it is cancelled
- Admin can list all orders (status filter and pagination) and update the order status
- Centralized error handling with a custom ApiError class, asyncHandler wrapper and error middleware

## Tech Stack

- Node.js
- Express
- MongoDB + Mongoose
- bcrypt
- jsonwebtoken
- cookie-parser
- multer
- cloudinary
- dotenv

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Create a .env file

```
PORT=8000
MONGO_URI=mongodb://localhost:27017
ACCESS_TOKEN_SECRET=your_access_secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your_refresh_secret
REFRESH_TOKEN_EXPIRY=10d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

For MongoDB Atlas, use your connection string instead: `mongodb+srv://<username>:<password>@<cluster-url>`

The database name (Ecommerce_Api) is added automatically in the code, so do not put it in MONGO_URI.

You need a free Cloudinary account for the three CLOUDINARY values. Never push the .env file to GitHub.

### 3. Run the server

```bash
node src/index.js
```

The server starts at http://localhost:8000.

### 4. Make an admin

The role is never taken from the request body. Register a normal user, then open the users collection in MongoDB Compass, change the role of that user to `admin` and login again.

## Project Structure

```
Ecommerce_Api/
├── src/
│   ├── controllers/
│   │   ├── user.controller.js
│   │   ├── product.controller.js
│   │   ├── cart.controller.js
│   │   └── order.controller.js
│   ├── db/
│   │   └── db.js
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   ├── role.middleware.js
│   │   ├── multer.middleware.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── user.model.js
│   │   ├── product.model.js
│   │   ├── cart.model.js
│   │   └── order.model.js
│   ├── routes/
│   │   ├── user.routes.js
│   │   ├── product.routes.js
│   │   ├── cart.routes.js
│   │   └── order.routes.js
│   ├── utils/
│   │   ├── apiError.js
│   │   ├── asyncHandler.js
│   │   └── cloudinary.js
│   ├── app.js
│   ├── constants.js
│   └── index.js
├── public/
│   └── temp/
├── .env
├── .gitignore
└── package.json
```

## API Endpoints

### Auth

Base URL: `/api/v1/auth`

| Method | Endpoint | Description | Protected |
|---|---|---|---|
| POST | /api/v1/auth/register | Register a new user | No |
| POST | /api/v1/auth/login | Login and receive tokens | No |
| POST | /api/v1/auth/logout | Logout | Yes |
| GET | /api/v1/auth/me | Get the logged-in user's data | Yes |

### Products

Base URL: `/api/v1/products`

| Method | Endpoint | Description | Protected |
|---|---|---|---|
| POST | /api/v1/products | Create a product | Admin |
| GET | /api/v1/products | Get all products (page, search, filters) | No |
| GET | /api/v1/products/:id | Get a single product | No |
| PATCH | /api/v1/products/:id | Update a product (only the sent fields) | Admin |
| DELETE | /api/v1/products/:id | Delete a product | Admin |
| PATCH | /api/v1/products/:id/image | Upload the product image | Admin |

### Cart

Base URL: `/api/v1/cart` (all routes need login)

| Method | Endpoint | Description | Protected |
|---|---|---|---|
| GET | /api/v1/cart | Get my cart with products and total | Yes |
| POST | /api/v1/cart/items | Add a product to the cart | Yes |
| PATCH | /api/v1/cart/items/:productId | Change the quantity of an item | Yes |
| DELETE | /api/v1/cart/items/:productId | Remove one item | Yes |
| DELETE | /api/v1/cart | Empty the cart | Yes |

### Orders

Base URL: `/api/v1/orders` (all routes need login)

| Method | Endpoint | Description | Protected |
|---|---|---|---|
| POST | /api/v1/orders | Create an order from my cart | Yes |
| GET | /api/v1/orders/my | Get my orders (newest first) | Yes |
| GET | /api/v1/orders | Get all orders (status filter and page) | Admin |
| GET | /api/v1/orders/:id | Get one order | Owner or admin |
| PATCH | /api/v1/orders/:id/cancel | Cancel my pending order | Owner |
| PATCH | /api/v1/orders/:id/status | Change the order status | Admin |

## Pagination, Search and Filters

`GET /api/v1/products` accepts optional query parameters:

| Param | Description | Example |
|---|---|---|
| page | Page number (default 1) | /api/v1/products?page=2 |
| limit | Products per page (default 10, max 100) | /api/v1/products?limit=5 |
| search | Search in product names (not case sensitive) | /api/v1/products?search=almond |
| category | Exact category | /api/v1/products?category=nuts |
| minPrice | Minimum price | /api/v1/products?minPrice=100 |
| maxPrice | Maximum price | /api/v1/products?maxPrice=500 |
| all | All of them together | /api/v1/products?search=almond&category=nuts&minPrice=100&maxPrice=2000&page=1&limit=5 |

The response also includes page, limit, total and totalPages.

`GET /api/v1/orders` (admin) accepts `status` (pending, shipped, delivered or cancelled), `page` and `limit`.

## Authentication

After login, the access token is set in a cookie automatically. For protected routes you can also send it in the header:

```
Authorization: Bearer <accessToken>
```

Admin routes check the user's role after the token is verified, and return 403 if the user is not an admin.

## Schemas

### User

| Field | Type | Required | Rules |
|---|---|---|---|
| name | String | Yes | unique, lowercase, trimmed |
| email | String | Yes | unique, lowercase, trimmed |
| password | String | Yes | stored as a bcrypt hash |
| refreshToken | String | No | removed on logout |
| role | String | No | user or admin, default user |

### Product

| Field | Type | Required | Rules |
|---|---|---|---|
| name | String | Yes | trimmed, max 100 characters |
| description | String | Yes | |
| price | Number | Yes | min 0 |
| stock | Number | No | min 0, default 0 |
| category | String | Yes | lowercase, trimmed |
| image | String | No | Cloudinary URL |
| createdBy | ObjectId | Yes | reference to User |

### Cart

| Field | Type | Required | Rules |
|---|---|---|---|
| user | ObjectId | Yes | reference to User, unique (one cart per user) |
| items | Array | No | each item has product (reference to Product) and quantity (min 1) |

### Order

| Field | Type | Required | Rules |
|---|---|---|---|
| user | ObjectId | Yes | reference to User |
| items | Array | Yes | each item has product, name, price (snapshot) and quantity (min 1) |
| totalPrice | Number | Yes | min 0, calculated on the server |
| shippingAddress | Object | Yes | address, city and phone, all required |
| status | String | No | pending, shipped, delivered or cancelled, default pending |
| paymentStatus | String | No | unpaid, paid or failed, default unpaid |

## Example Requests

### Create a product (admin)

POST /api/v1/products

```json
{
  "name": "Almond",
  "description": "Fresh California almonds",
  "price": 1200,
  "stock": 50,
  "category": "nuts"
}
```

Response (201):

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "_id": "6650f1c2a1b2c3d4e5f67890",
    "name": "Almond",
    "price": 1200,
    "stock": 50,
    "category": "nuts",
    "createdBy": "6650f1c2a1b2c3d4e5f67111"
  }
}
```

### Add a product to the cart

POST /api/v1/cart/items

```json
{
  "productId": "6650f1c2a1b2c3d4e5f67890",
  "quantity": 2
}
```

### Place an order

POST /api/v1/orders

```json
{
  "shippingAddress": {
    "address": "Main Bazar",
    "city": "Timergara",
    "phone": "03001234567"
  }
}
```

Response (201):

```json
{
  "success": true,
  "message": "Order placed successfully",
  "data": {
    "items": [
      { "name": "Almond", "price": 1200, "quantity": 2 }
    ],
    "totalPrice": 2400,
    "status": "pending",
    "paymentStatus": "unpaid"
  }
}
```

### Upload a product image (admin)

PATCH /api/v1/products/:id/image

Send the request as `form-data` with a file under the key `image` (jpeg, png or webp, max 2MB). The response contains the Cloudinary URL.

### Error response

A normal user creating a product:

POST /api/v1/products

Response (403):

```json
{
  "success": false,
  "message": "Admin access required"
}
```

## Status Codes

| Code | Meaning |
|---|---|
| 200 | Request successful (an empty list is also 200) |
| 201 | Created |
| 400 | Missing or invalid field, invalid id, not enough stock, empty cart, wrong file type or size |
| 401 | Wrong password, or missing or invalid token |
| 403 | Not an admin, or not the owner of the order |
| 404 | User, product, cart item or order not found |
| 409 | User with this name or email already exists |
| 500 | Server or database error |

## Error Handling

- ApiError: custom error class that carries a status code
- asyncHandler: wraps controllers so async errors are passed to the error middleware
- errorHandler: one middleware that sends every error response in the same format (Mongoose validation errors and Multer errors are returned as 400)

## Limitations

- No database transactions. A local standalone MongoDB does not support transactions. Placing an order (create the order, reduce the stock, empty the cart) and cancelling an order (change the status, restore the stock) are separate steps. If the server crashes in the middle, or two users buy the last item at the same time, the stock and the orders can become inconsistent. Stock is changed with `$inc` to reduce this problem, but a replica set with transactions is the proper fix.
- A cancelled or delivered order cannot be changed again, and an order can only be set to cancelled through the cancel endpoint, so the stock is always restored.

## Testing

Test the endpoints with Postman or Thunder Client. For the image upload use Body, then form-data (not raw JSON).

## What I Learned

- Roles and admin-only routes, and why the role must never come from the request body
- Price snapshot in orders, so an old order does not change when the product price changes
- Changing stock with `$inc` instead of reading and saving the document
- Checking every item before changing anything (stock check before creating the order)
- Comparing ObjectIds with `.toString()`, and why `populate` changes what `item.product` is
- Checking `!== undefined` instead of a falsy check, so values like `0` are not ignored
- Building a filter object only from the values that are sent, and using the same filter for `countDocuments`
- File upload flow: Multer saves to a temp folder, Cloudinary stores the image, the temp file is deleted in `finally`
- Route order: `/my` must come before `/:id`

## Author

Waleed Khan