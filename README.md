Project Title

**College Resource Portal**
*(A MERN stack web application for sharing study materials, notes, and projects among students.)*

---

## 🧠 Project Overview

A full-stack web app where **students can upload, download, and manage academic materials** like notes, projects, and question papers.
It includes:

* **User roles:** Admin and Student
* **File management:** Upload/download
* **Search and filter:** Based on subject, semester, or tags
* **Interaction:** Comments and ratings
* **Admin control:** Approve or reject uploads

---

## 🧩 **System Architecture**

### **1. Frontend (React)**

**Responsibilities:**

* UI for browsing, uploading, and downloading resources
* Forms for login, registration, upload, and comments
* Role-based views (Admin dashboard vs. Student page)

**Main Pages:**

* Login / Register
* Home (list all approved resources)
* Upload Resource (for students)
* Resource Details (with comments)
* Admin Dashboard (approve/reject uploads)

**Key Libraries:**

* React Router → Page navigation
* Axios → API calls
* Tailwind CSS / Material UI → Styling
* React Toastify → Notifications

---

### **2. Backend (Node.js + Express)**

**Responsibilities:**

* Handle all API requests (CRUD)
* Validate user actions via JWT authentication
* File upload via **Multer**
* Connect to MongoDB for data storage

**API Routes Example:**

| Route                  | Method | Description              |
| ---------------------- | ------ | ------------------------ |
| /api/auth/register     | POST   | Register new user        |
| /api/auth/login        | POST   | Login & generate JWT     |
| /api/resources         | GET    | Fetch approved resources |
| /api/resources         | POST   | Upload resource          |
| /api/resources/:id     | PUT    | Update resource details  |
| /api/resources/:id     | DELETE | Delete resource          |
| /api/admin/pending     | GET    | View unapproved uploads  |
| /api/admin/approve/:id | PUT    | Approve resource         |

**Middleware:**

* `authMiddleware` – verify JWT token
* `adminMiddleware` – restrict admin-only routes
* `multerMiddleware` – handle file uploads

---

### **3. Database (MongoDB Atlas)**

**Collections:**

1. **users**

   ```js
   {
     name: String,
     email: String,
     password: String (hashed),
     role: String ("student" | "admin")
   }
   ```

2. **resources**

   ```js
   {
     title: String,
     description: String,
     subject: String,
     semester: Number,
     fileUrl: String,
     uploadedBy: ObjectId (ref: users),
     approved: Boolean,
     tags: [String],
     uploadDate: Date
   }
   ```

3. **comments**

   ```js
   {
     resourceId: ObjectId (ref: resources),
     userId: ObjectId (ref: users),
     comment: String,
     date: Date
   }
   ```

---

### **4. Deployment Setup**

* **Frontend:** Vercel / Netlify
* **Backend:** Render / Railway
* **Database:** MongoDB Atlas
* **File Storage Options:**

  * Free: store locally on backend (for testing)
  * Better: use Cloudinary / Firebase Storage for uploads

---

## 🔄 **Data Flow**

1. **User Authentication:**

   * Register/login → Backend validates credentials → Returns JWT
   * JWT stored in localStorage → Used for protected routes

2. **File Upload:**

   * Student uploads via form → File sent using Multer → Stored in backend/cloud
   * Status = “Pending approval”

3. **Admin Approval:**

   * Admin logs in → Sees pending list → Click “Approve” or “Reject”
   * Once approved → Resource visible to all students

4. **Search & View:**

   * Students can filter resources by subject, semester, or tags
   * Click resource → Download file + view comments

5. **Interaction:**

   * Logged-in users can comment on a resource
   * Admin can delete inappropriate content

---

## 📂 Folder Structure

```
college-resource-portal/
│
├── backend/
│   ├── server.js
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── adminMiddleware.js
│   ├── models/
│   │   ├── userModel.js
│   │   ├── resourceModel.js
│   │   └── commentModel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── resourceRoutes.js
│   │   └── adminRoutes.js
│   └── uploads/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
│
└── README.md
```

---

## ⚙️ **Core Technologies**

| Layer          | Tools                      |
| -------------- | -------------------------- |
| Frontend       | React, Tailwind CSS, Axios |
| Backend        | Node.js, Express.js        |
| Database       | MongoDB Atlas              |
| Authentication | JWT + bcrypt               |
| File Upload    | Multer                     |
| Deployment     | Vercel + Render            |

---

## 💪 Optional Advanced Add-ons

* 📬 Email notifications when admin approves uploads (using Nodemailer)
* 🔎 Full-text search with MongoDB Atlas Search
* 📊 Dashboard analytics (total uploads, top subjects, active users)
* 🌐 Dark mode toggle
* 🧠 AI Summarizer (later addition: summarize PDF content using AI API)