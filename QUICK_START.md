# 🚀 Quick Start: Artist Registration System

## ⚡ 5-Minute Overview

### What Was Built

A complete **artist registration → admin management** system with:

- ✅ Single MongoDB collection (no separate Artist table)
- ✅ Role-based authentication (user, artist, admin)
- ✅ Artist status approval workflow (blocked → active)
- ✅ Admin dashboard for full CRUD operations
- ✅ Email OTP verification
- ✅ Role-based login redirects

---

## 🎯 Key Endpoints

### Registration & Auth

```
POST /api/auth/register
  → Creates artist with status="blocked" until OTP verified

POST /api/auth/verify-registration-otp
  → Verifies artist → status="active"

POST /api/auth/login
  → Returns JWT token only if status="active"
```

### Admin Management

```
GET  /api/admin/artists
  → List all artists (role="artist")

PUT  /api/admin/artist/:id
  → Update artist profile

PUT  /api/admin/artist-status
  → Block/Unblock toggle

DELETE /api/admin/user/:id
  → Delete artist
```

---

## 📊 Data In MongoDB

**Single User Collection - Artist Example:**

```javascript
{
  _id: ObjectId(...),
  name: "Priya Desai",
  email: "priya@email.com",
  password: "$2a$12$...", // bcrypt
  phone: "9876543210",
  role: "artist",          // ← The key difference
  status: "active",        // "active" | "blocked"

  // Artist-specific fields
  craftCategory: "Bandhani (Tie-Dye)",
  experienceYears: 5,
  portfolioImages: [],

  // Verification
  isVerified: true,

  // Timestamps
  createdAt: ISODate(...),
  updatedAt: ISODate(...)
}
```

---

## 🔄 Workflows

### Artist: Register → Login → Uses Platform

```
1. Fill form at /artist-register
2. System saves with status="blocked"
3. Verify OTP → status becomes "active"
4. Login at /artist-login
5. Redirects to /artist/dashboard
```

### Admin: Approve/Block/Delete Artists

```
1. Login at /admin-login
2. Go to /admin/artists
3. See all registered artists
4. Block: Click status → artist can't login
5. Edit: Click pencil → update details
6. Delete: Click trash → remove artist
```

---

## 🧪 Quick Test

### Test 1: Register Artist (30 seconds)

```bash
1. Go to http://localhost:5173/artist-register
2. Fill form with test data
3. Click "Register as Artist"
4. Copy OTP from console or email
5. Verify and redirect
```

### Test 2: Admin Approve (20 seconds)

```bash
1. Go to http://localhost:5173/admin-login
2. Login as admin
3. Navigate to "Manage Artists"
4. See the artist you just registered
5. Click actions: View, Edit, Block, Delete
```

### Test 3: Artist Login (10 seconds)

```bash
1. Go to http://localhost:5173/artist-login
2. Enter test artist email & password
3. Redirects to /artist/dashboard
4. localStorage has token, userRole="artist"
```

---

## 💾 Database Check

**See all artists:**

```javascript
db.users.find({ role: "artist" });
```

**Count by status:**

```javascript
db.users.aggregate([
  { $match: { role: "artist" } },
  { $group: { _id: "$status", count: { $sum: 1 } } },
]);
```

**Find specific artist:**

```javascript
db.users.findOne({ email: "artist@test.com" });
```

---

## 🔑 localStorage After Login

```javascript
// You'll see these keys:
token; // "eyJhbGciOiJIUzI1NiI..."
userRole; // "artist"
userId; // ObjectId string
userName; // "Artist Name"
userEmail; // "artist@email.com"
```

---

## 🆘 Common Issues & Fixes

| Problem                     | Solution                                        |
| --------------------------- | ----------------------------------------------- |
| Artist can't login          | Check if `status="blocked"` in DB               |
| OTP not sent                | SMTP not configured? Check console for `devOtp` |
| Admin page shows no artists | Make sure role="artist" in DB                   |
| Redirects to wrong page     | Clear localStorage, logout, login again         |
| API 404 errors              | Check backend routes in `/api/admin/artists`    |

---

## 📝 Files to Review

**Most Important:**

1. `backend/models/User.js` - Schema with artist fields
2. `backend/controllers/adminController.js` - Artist management logic
3. `src/admin/pages/ManageArtists.jsx` - Admin UI
4. `src/ARTIST/pages/Artistregister.jsx` - Registration form
5. `ARTIST_REGISTRATION_SYSTEM.md` - Full documentation

---

## ✅ Verification Checklist

- [ ] Artist can register
- [ ] OTP works
- [ ] Artist status changes from "blocked" to "active"
- [ ] Artist can login
- [ ] Admin can see all artists
- [ ] Admin can edit, block, delete
- [ ] Login redirects by role work
- [ ] localStorage has correct keys
- [ ] MongoDB has correct data

---

## 🎓 Learning Resources

Want to understand the system better?

1. **User Model** → See how artist fields are stored
2. **authController.js** → Understand registration flow
3. **adminController.js** → See how admin manages artists
4. **ManageArtists.jsx** → See how frontend calls API

---

## 🚀 Next Steps

### To Deploy:

1. Set environment variables (.env)
2. Configure SMTP for production
3. Update frontend API_BASE_URL
4. Run database migrations
5. Test all flows with real data

### To Extend:

- Add portfolio image upload
- Send approval email to artist
- Add artist reviews/ratings
- Create artist analytics dashboard
- Add product listing for artists

---

## 📞 Need Help?

If something doesn't work:

1. **Check browser console** for JavaScript errors
2. **Check backend logs** for API errors
3. **Check MongoDB** to see if data is being saved
4. **Check network tab** to see API responses
5. **Clear localStorage** and try again

---

**Status:** ✅ Ready for Testing  
**Database:** Single User Collection  
**Authentication:** JWT + Role-Based  
**Admin Control:** Full CRUD Support
