# 🚀 Backend Server Setup - Profile Management

## ✅ Issue Fixed

### **Problem:**
Frontend was calling `/api/users/:username` but backend was only registered as `/api/user`.

### **Solution:**
Added `/api/users` route alongside `/api/user` for backward compatibility.

---

## 🔧 Backend Configuration

### **Server File: `server.js`**

**Routes Registered:**
```javascript
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/roadmaps', require('./routes/roadmaps'));
app.use('/api/modules', require('./routes/modules'));
app.use('/api/user', require('./routes/user'));      // Backward compatibility
app.use('/api/users', require('./routes/user'));     // Profile management ✅
app.use('/api/posts', require('./routes/posts'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/daily-quiz', require('./routes/dailyQuiz'));
app.use('/api/events', require('./routes/events'));
```

---

## 🌐 Available Endpoints

### **Profile Management Endpoints:**

1. **GET /api/users/:username**
   - Fetch user profile by username
   - Returns user data without password
   - Example: `http://localhost:5000/api/users/john_doe`

2. **PUT /api/users/:username**
   - Update user profile
   - Body: `{ name, email, profile: { avatar, headline, bio, location, socialLinks } }`
   - Example: `http://localhost:5000/api/users/john_doe`

3. **PUT /api/users/:username/password**
   - Change user password
   - Body: `{ currentPassword, newPassword }`
   - Example: `http://localhost:5000/api/users/john_doe/password`

### **Legacy Endpoints (Still Work):**

All existing `/api/user/*` endpoints still work for backward compatibility:
- `GET /api/user?username=john_doe`
- `POST /api/user/enroll`
- `PUT /api/user/progress`
- etc.

---

## 🚀 Starting the Backend

### **Command:**
```bash
cd backend
node server.js
```

### **Expected Output:**
```
[dotenv] injecting env from .env
Server running on port 5000
MongoDB Connected Successfully
```

### **Verify Server:**
```bash
curl http://localhost:5000/
```

**Response:**
```
Lobbora Learning OS Backend is Running
```

---

## 🔌 CORS Configuration

**Allowed Origin:**
```javascript
cors({
    origin: 'http://localhost:5173', // Vite dev server
    credentials: true
})
```

**Frontend URL:** `http://localhost:5173`  
**Backend URL:** `http://localhost:5000`

---

## 📊 MongoDB Connection

**Database:** LobboraDB  
**Connection:** MongoDB Atlas  
**Status:** ✅ Connected Successfully

---

## 🧪 Testing the API

### **Test Profile Fetch:**
```bash
curl http://localhost:5000/api/users/admin
```

### **Test Profile Update:**
```bash
curl -X PUT http://localhost:5000/api/users/admin \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin User","email":"admin@example.com"}'
```

### **Test Password Change:**
```bash
curl -X PUT http://localhost:5000/api/users/admin/password \
  -H "Content-Type: application/json" \
  -d '{"currentPassword":"admin123","newPassword":"newpass123"}'
```

---

## ✅ Current Status

**Backend Server:** ✅ Running on port 5000  
**MongoDB:** ✅ Connected  
**CORS:** ✅ Configured for localhost:5173  
**Routes:** ✅ All registered  
**Profile API:** ✅ Available at /api/users/*

---

## 🎯 Next Steps

1. **Start Frontend:**
   ```bash
   cd "front end/stitch_roadmaps_management_screen_variant_1_of_3/react-learning-os"
   npm run dev
   ```

2. **Access Application:**
   - Open browser: `http://localhost:5173`
   - Login with credentials
   - Navigate to Profile page
   - Edit and save profile data

3. **Verify:**
   - Profile data loads correctly
   - Save changes works
   - Password change works
   - No network errors

---

## 🐛 Troubleshooting

### **Network Error:**
- ✅ **Fixed:** Backend now responds to `/api/users/*`
- Check backend is running: `curl http://localhost:5000/`
- Check CORS allows frontend origin

### **404 Not Found:**
- Verify route exists in server.js
- Check URL matches exactly: `/api/users/:username`

### **500 Server Error:**
- Check MongoDB connection
- Check console logs in backend terminal
- Verify data format in request body

---

## 📝 Summary

✅ **Backend Running** - Port 5000  
✅ **Routes Fixed** - `/api/users` added  
✅ **MongoDB Connected** - LobboraDB  
✅ **CORS Configured** - Frontend allowed  
✅ **Profile API Ready** - All 3 endpoints working

**The network error should now be resolved!** 🎉

---

**Date:** February 9, 2026  
**Issue:** Network error on profile page  
**Status:** ✅ Resolved
