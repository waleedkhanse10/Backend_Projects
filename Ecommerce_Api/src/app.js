import express, { urlencoded } from "express";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middlewares/errorHandler.js";
import userRouter from "./routes/user.routes.js"
import productRouter from './routes/product.routes.js'
import cartRouter from "./routes/cart.routes.js"
import orderRouter from "./routes/order.routes.js"

const app = express();

app.use(
    express.json({
        limit: "16kb",
    }),
);
app.use(
    urlencoded({
        extended: true,
        limit: "16kb",
    }),
);
app.use(cookieParser());

app.use('/api/v1/auth', userRouter)

app.use('/api/v1/products', productRouter)

app.use('/api/v1/cart', cartRouter)

app.use('/api/v1/orders', orderRouter)

app.use(errorHandler);

export { app };
