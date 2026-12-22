# Thrifty Hub 🌿👗

> **Thrifty Hub** is a full-stack peer-to-peer sustainable e-commerce marketplace for pre-loved fashion, vintage grails, streetwear, and circular wardrobe exchange.

---

## 📁 Project Architecture

```
├── backend/
│   ├── config/ (db.js, cloudinary.js)
│   ├── models/ (User.js, Product.js, Order.js, Message.js, Review.js, Category.js)
│   ├── routes/ (auth.js, products.js, users.js, orders.js, messages.js, reviews.js, upload.js)
│   ├── middleware/ (auth.js, errorHandler.js, upload.js)
│   ├── utils/ (generateToken.js, sendEmail.js, seeder.js)
│   ├── server.js
│   └── .env
└── frontend/
    ├── src/
    │   ├── components/ (Navbar.jsx, Footer.jsx, ProductCard.jsx, Filters.jsx, Chat.jsx)
    │   ├── pages/ (Home.jsx, Shop.jsx, ProductDetail.jsx, Login.jsx, Register.jsx, Dashboard.jsx, Cart.jsx)
    │   ├── context/ (AuthContext.jsx, CartContext.jsx, SocketContext.jsx)
    │   ├── services/ (api.js)
    │   ├── redux/ (store.js, slices/productSlice.js, slices/chatSlice.js)
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    └── .env
```

---

## 🚀 Key Features

- **Authentication & Roles**: JWT Bearer token authentication, bcrypt password hashing, role support (`buyer`, `seller`, `admin`).
- **Catalog & Advanced Filtering**: Filter pre-loved items by category, condition (*Brand New, Like New, Gently Used, Vintage, Fair*), price range, search keywords, and sort orders.
- **Thrift Shopping Cart**: Unique one-of-a-kind piece validation, subtotal calculation, instant checkout simulation.
- **Seller Wardrobe Dashboard**: Manage wardrobe listings, track orders, publish new items with image uploads and condition tags.
- **Real-Time Direct Messaging (Socket.io)**: Buyers and sellers can negotiate, ask condition questions, and message each other directly with instant unread badges and online status.
- **Cloud Media Uploads**: Multer upload pipeline supporting both Cloudinary and local disk storage fallback.
- **State Management**: Dual architecture leveraging **React Context** (Auth, Cart, Socket presence) and **Redux Toolkit** (Product catalog and Chat store).

---

## 🛠️ Quick Start Guide

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Start MongoDB locally (or set your MongoDB Atlas URI in backend/.env)
# mongod

# (Optional) Seed initial demo categories and products
npm run seed

# Run dev server with auto-reload (port 5001)
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server (port 5173)
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## ⚙️ Environment Variables

### `backend/.env`
- `PORT`: Server port (default `5001`)
- `MONGO_URI`: MongoDB connection string (default `mongodb://localhost:27017/thrifty_hub`)
- `JWT_SECRET`: Secret key for JWT signing
- `CLOUDINARY_*`: Cloudinary cloud name, API key & secret (optional)
- `CLIENT_URL`: URL of frontend app (`http://localhost:5173`)

### `frontend/.env`
- `VITE_API_URL`: Backend API URL (`http://localhost:5001/api`)
- `VITE_SOCKET_URL`: Socket.io server URL (`http://localhost:5001`)

