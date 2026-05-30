# ✅ Quick Verification Checklist

## Before You Start

1. **Ensure backend is running:**

   ```bash
   cd backend
   npm start
   ```

   ✅ Should see: "Server running on port 5000"

2. **Ensure frontend dev server is running:**

   ```bash
   npm run dev
   ```

   ✅ Should see: "Local: http://localhost:5173"

3. **Open browser console:**
   - Press F12 or Right-click → Inspect
   - Look for any errors (red text)
   - Note any "devOtp" messages

---

## Test Sequence (Do in Order)

### ✅ Test 1: User Registration (5 min)

**Goal:** Register a new regular user

```
Steps:
1. Go to http://localhost:5173/register
2. Fill form:
   Name: Test User
   Email: testuser123@gmail.com
   Phone: 9876543210
   Gender: Male
   Address: 123 Test Street
   City: Mumbai
   State: Maharashtra
   Zip: 400001
   Password: Test@12345
   Confirm: Test@12345
3. Click "Register as User" button
4. Check console for OTP

Expected Result:
✅ See success message
✅ Redirect to /verify-email page
✅ Shows "testuser123@gmail.com"
✅ Console shows "devOtp: XXXXXX"

If Not Working:
❌ Check console for errors
❌ Check that backend is running
❌ Verify email format is correct
```

---

### ✅ Test 2: OTP Verification (5 min)

**Goal:** Verify email with OTP

```
Steps:
1. You should be on /verify-email page
2. Copy the OTP from console (look for "devOtp:")
3. Paste OTP into the 6-digit box
4. Click "Verify OTP"

Expected Result:
✅ See success message
✅ Redirect to /login page
✅ Browser shows URL changed to /login

If Not Working:
❌ Check that you entered 6 digits
❌ Check that OTP matches exactly
❌ Look in console for error message
❌ Try Resend OTP and re-enter
```

---

### ✅ Test 3: User Login (5 min)

**Goal:** Login with newly created user

```
Steps:
1. You should be on /login page
2. Enter:
   Email: testuser123@gmail.com
   Password: Test@12345
3. Click "Sign In"

Expected Result:
✅ See success message
✅ Redirect to homepage (/)
✅ Console shows token in localStorage
✅ Header shows user menu

If Not Working:
❌ Check that email is correct
❌ Check that password matches what you entered
❌ Verify OTP was completed
❌ Check that isVerified=true in DB
```

---

### ✅ Test 4: Artist Registration (5 min)

**Goal:** Register a new artist

```
Steps:
1. Go to http://localhost:5173/artist-register
2. Fill form:
   Name: Test Artist
   Email: testartist123@gmail.com
   Phone: 9876543211
   Gender: Female
   Address: 456 Studio Lane
   City: Ahmedabad
   State: Gujarat
   Zip: 380001
   Craft: Block Printing
   Experience: 3–5 years
   Password: Artist@12345
   Confirm: Artist@12345
3. Click "Create Account"
4. Check console for OTP

Expected Result:
✅ See success message with devOtp
✅ Redirect to /verify-email
✅ Shows "testartist123@gmail.com"

If Not Working:
❌ Check all fields are filled
❌ Check craft is selected
❌ Check experience is selected
❌ Verify password strength
```

---

### ✅ Test 5: Artist OTP Verification (5 min)

**Goal:** Verify artist email

```
Steps:
1. Copy OTP from console
2. Paste into OTP input
3. Click "Verify OTP"

Expected Result:
✅ See success message
✅ Redirect to /artist-login (NOT /login)
✅ URL should show /artist-login

If Not Working:
❌ Check that OTP is correct
❌ Verify 6 digits were entered
❌ Check that role in state is "artist"
```

---

### ✅ Test 6: Artist Login (5 min)

**Goal:** Login as artist

```
Steps:
1. You should be on /artist-login page
2. Enter:
   Email: testartist123@gmail.com
   Password: Artist@12345
3. Click "Sign In"

Expected Result:
✅ See success message
✅ Redirect to /artist/dashboard
✅ URL shows /artist/dashboard
✅ Dashboard loads with artist menu

If Not Working:
❌ Check email is correct
❌ Check password matches
❌ Verify OTP was completed
❌ Check artist status in DB (should be 'active')
❌ Check userRole in localStorage is 'artist'
```

---

### ✅ Test 7: Verify Database Data (5 min)

**Goal:** Check that data was stored correctly

```
MongoDB Commands:

1. Connect to MongoDB:
   mongosh

2. Switch to database:
   use hastkalahub

3. Check user was created:
   db.users.findOne({ email: "testuser123@gmail.com" })

   Should see:
   ✅ role: "user"
   ✅ status: "active"
   ✅ isVerified: true
   ✅ name, email, phone, address, city, state, zip

4. Check artist was created:
   db.users.findOne({ email: "testartist123@gmail.com" })

   Should see:
   ✅ role: "artist"
   ✅ status: "active"
   ✅ isVerified: true
   ✅ craftCategory: "Block Printing"
   ✅ experienceYears: 5
   ✅ Single user collection (not separate Artist table)

5. Check tokens are empty:
   Should NOT see: otpCode, otpExpiresAt
   (These are cleared after verification)
```

---

### ✅ Test 8: localStorage Check (5 min)

**Goal:** Verify auth data is stored correctly

```
Steps:
1. Login as user
2. Open Developer Tools (F12)
3. Go to Application → Storage → Local Storage
4. Look for these keys:

For User Login:
✅ token: "eyJhb..." (JWT token)
✅ userRole: "user"
✅ userId: "user_id_here"
✅ userName: "Test User"
✅ userEmail: "testuser123@gmail.com"

For Artist Login:
✅ token: "eyJhb..." (JWT token)
✅ userRole: "artist"
✅ userId: "artist_id_here"
✅ userName: "Test Artist"
✅ userEmail: "testartist123@gmail.com"

For Admin Login (if needed):
✅ token: "eyJhb..." (JWT token)
✅ userRole: "admin"
✅ userId: "admin_id_here"
✅ userName: "Admin Name"
```

---

## Summary: What Should Work

### ✅ User Registration Flow

- Register form works
- OTP sent and displayed
- OTP verification works
- Login page accessible
- User can login
- Redirect to homepage works
- Data saved in MongoDB

### ✅ Artist Registration Flow

- Register form with craft fields works
- OTP sent and displayed
- OTP verification works
- Redirect to artist-login (not /login)
- Artist can login
- Redirect to /artist/dashboard works
- Data saved in MongoDB with craft fields

### ✅ Authentication

- Token stored in localStorage
- userRole stored correctly
- All 3 roles can login (user, artist, admin)
- Redirects are role-based
- Logout clears localStorage
- Protected routes prevent access without login

### ✅ Database

- Users in single collection
- Artist data stored in same User doc
- OTP fields cleared after verification
- isVerified set to true
- status set to 'active' after verification
- No separate Artist collection needed

---

## 🚨 Common Issues & Fixes

### Issue: "OTP sent" but doesn't show in console

**Fix:**

1. Check that console is open (F12)
2. Look in "Console" tab (not Network or Elements)
3. Search for "devOtp" text
4. If still not showing, SMTP might be configured
5. Contact admin to check .env

---

### Issue: "Email already exists" error

**Fix:**

1. Use a different email address
2. Or delete old test user from MongoDB:
   ```
   db.users.deleteOne({ email: "testuser123@gmail.com" })
   ```

---

### Issue: "Please verify your email OTP" when trying to login

**Fix:**

1. User hasn't completed OTP verification
2. Go back and verify email
3. Or manually set isVerified=true in database:
   ```
   db.users.updateOne(
     { email: "testuser123@gmail.com" },
     { $set: { isVerified: true } }
   )
   ```

---

### Issue: "Account is blocked" when logging in as artist

**Fix:**

1. Artist OTP verification didn't complete
2. Go to /verify-email and verify OTP again
3. Or manually update in DB:
   ```
   db.users.updateOne(
     { email: "testartist123@gmail.com" },
     { $set: { status: "active", isVerified: true } }
   )
   ```

---

### Issue: Wrong redirect after login (user → /artist/dashboard)

**Fix:**

1. Check that correct role logged in
2. Verify userRole in localStorage
3. Check that token is valid
4. Clear all localStorage and try again:
   ```javascript
   localStorage.clear();
   ```

---

## ✅ Final Verification

All tests passed? Great! 🎉

Your system is ready for:

- ✅ User testing
- ✅ Feature demo
- ✅ Production deployment
- ✅ Real user signups

---

## Next Steps

1. ** Test with real emails** (after SMTP setup)
2. **Test with multiple users** simultaneously
3. **Load testing** - Can system handle 100 signups?
4. **Security testing** - Try SQL injection, XSS
5. **UI/UX testing** - Test on mobile devices
6. **Performance testing** - Check page load times
7. **Email testing** - Verify SMTP works
8. **Deploy to staging** - Test on real server
9. **Deploy to production** - Go live!
10. **Monitor** - Track signups and errors

---

## Estimated Time

Total testing time: **45-60 minutes**

- Test 1 (User Reg): 5 min
- Test 2 (OTP Verify): 5 min
- Test 3 (User Login): 5 min
- Test 4 (Artist Reg): 5 min
- Test 5 (Artist OTP): 5 min
- Test 6 (Artist Login): 5 min
- Test 7 (DB Check): 5 min
- Test 8 (localStorage): 5-10 min
- Troubleshooting: 5-10 min (if needed)

---

**Good luck with testing!** 🚀

If you find any issues, check the detailed guide in **USER_ARTIST_REGISTRATION_GUIDE.md**
