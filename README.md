# 🍽️ FoodBridge

**Connecting surplus to smiles.**

A Smart Food Redistribution System that connects restaurants with surplus food to NGOs and volunteers who can rescue and deliver it — in real time.

🔗 **Live Demo:** [foodbridge-tan.vercel.app](https://foodbridge-tan.vercel.app)

---

## 📌 The Problem

Every day, restaurants and food businesses discard edible surplus food while NGOs and shelters struggle to source meals for the people they serve. The gap isn't a lack of food — it's a lack of a fast, reliable way to connect the two sides before the food goes to waste.

**FoodBridge** is a Smart Food Redistribution System that closes that gap by giving restaurants a way to instantly list surplus food, and giving NGOs/volunteers a live dashboard to claim, pick up, and deliver it — with the whole journey tracked in real time.

---

## 👥 How It Works

FoodBridge has three user roles:

| Role | What they can do |
|---|---|
| 🍴 **Restaurant** | Lists surplus food (name, quantity, pickup location) |
| 🏢 **NGO** | Browses available listings, claims food, picks it up, marks it delivered |
| 🙋 **Volunteer** | Same as NGO — claims, picks up, and delivers food on the ground |

### The Food Lifecycle

Every food listing moves through a clear, trackable status flow:

```
available  →  claimed  →  picked  →  delivered
```

- **Available** — Restaurant has just listed the food
- **Claimed** — An NGO/volunteer has claimed it (locked to them — no one else can take it)
- **Picked Up** — The claimer has collected it from the restaurant
- **Delivered** — The food has reached the people who need it

All status transitions are validated and authorized on the backend, so only the user who claimed a listing can mark it as picked up or delivered.

---

## 📸 Screenshots

**Login**
![Login screen](./screenshots/login.png)

**Sign Up — choose your role**
![Registration screen with role selection](./screenshots/register.png)

**Restaurant — Donate Food**
![Donate food form](./screenshots/add-food.png)

**NGO/Volunteer Dashboard — all listings available**
![Dashboard showing available food listings](./screenshots/dashboard-empty.png)

**Dashboard — full lifecycle in action**
*Claimed → Picked Up → Delivered → Available, all visible at once*
![Dashboard showing food at different stages of the lifecycle](./screenshots/dashboard-flow.png)

---

## ✨ Key Features

- 🔐 **Secure authentication** — JWT-based login with bcrypt-hashed passwords
- 🎭 **Role-based access control** — Restaurants, NGOs, and Volunteers see different views and actions
- 📍 **Live location tools** — GPS-based "use my location" + real address autocomplete (via OpenStreetMap Nominatim), so users don't have to type addresses manually
- 📊 **Real-time dashboard** — Live status badges, stats, and filters (by status and by location)
- 🎨 **Smooth, modern UI** — Built with Tailwind CSS and Framer Motion animations

---

## 🛠️ Tech Stack

**Frontend (`/client`)**
- React 19
- React Router
- Tailwind CSS
- Framer Motion (animations)
- Axios (API calls)

**Backend (`/server`)**
- Node.js + Express
- MongoDB + Mongoose
- JWT (`jsonwebtoken`) for auth
- bcrypt for password hashing

**External API**
- [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) — for reverse geocoding and address search

**Deployment**
- Frontend → Vercel
- Backend → Render

---

## 📁 Project Structure

```
foodbridge-
├── client/                 # React frontend
│   └── src/
│       ├── pages/
│       │   ├── Login.js
│       │   ├── Register.js
│       │   ├── AddFood.js      # Restaurant: list surplus food
│       │   ├── Dashboard.js    # Browse, claim, track food
│       │   └── Deliver.js
│       └── App.js
│
├── server/                 # Express backend
│   ├── config/
│   │   └── db.js            # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   └── foodController.js  # create / claim / pickup / deliver logic
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── VerifyToken.js
│   │   └── roleMiddleware.js   # restricts actions by role
│   ├── models/
│   │   ├── User.js            # name, email, password, role, phone, location
│   │   └── Food.js            # name, quantity, place, status, addedBy, claimedBy
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── foodRoutes.js
│   └── server.js
│
└── package.json
```

---

## 🚀 Running Locally

### Prerequisites
- Node.js (v18+ recommended)
- A MongoDB connection string (local or [MongoDB Atlas](https://www.mongodb.com/atlas))

### 1. Clone the repo
```bash
git clone https://github.com/ragamashish/foodbridge-.git
cd foodbridge-
```

### 2. Backend setup
```bash
npm install
```

Create a `.env` file in the root directory:
```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
PORT=5000
```

Start the backend:
```bash
npm run dev
```

### 3. Frontend setup
```bash
cd client
npm install
npm start
```

The app will run on `http://localhost:3000` (frontend) and connect to the backend on `http://localhost:5000`.

> **Note:** The deployed frontend currently points to a live Render backend URL. For local development, update the API base URL in the frontend code to point to your local server instead.

---

## 🌱 Future Scope

- 🤖 **AI-powered matching** — automatically suggest the nearest/most relevant NGO for a given listing based on location and capacity
- 📈 **Demand & waste prediction** — use historical data to help restaurants predict surplus and NGOs anticipate supply
- 🔔 **Real-time notifications** — alert NGOs/volunteers instantly when new food is listed nearby
- 📱 **Mobile app version** for on-the-go volunteers
- 🗺️ **Map view** of all active listings instead of just a list/grid

---

## 📄 License

This project currently has no license specified. Add one (e.g., MIT) if you plan to open it up for contributions.

---

## 🙋 Author

Built by [ragamashish](https://github.com/ragamashish)
