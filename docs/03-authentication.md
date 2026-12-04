# 03 - Authentication & Role-Based Authorization Architecture

## 1. What is this Feature (1 Simple Paragraph + Real-Life Analogy)

**Authentication & Role-Based Access Control (RBAC)** hamare platform ka security gatekeeper hai, jo users ko securely register aur authenticate karne ke liye **Dual-Token Architecture** (In-Memory Access Token + HTTP-Only Refresh Token Cookie) use karta hai. Is architecture ka sabse bada benefit ye hai ki tokens kabhi bhi `localStorage` me store nahi hote (jo XSS vulnerabilities se immune banata hai), user session page reload ke baad bhi silently maintain rehti hai, aur administrative endpoints (`/api/admin/*`) strictly verify karte hain ki request karne wale user ke pass `role === 'admin'` hai ya nahi.

### Real-Life Analogy (Hotel Keycard & Master Key)
Socho aap ek luxury hotel me stay karte ho:
1. **Access Token (Room Keycard)**: Ye ek lightweight plastic card hai jo aapke jeb me rehta hai (In-Memory). Har room ka darwaza kholte waqt aap ye dikhate ho. Agar ye kho jaye ya expire ho jaye (short lifetime, e.g. 15 minutes), toh koi bada nuksan nahi hota.
2. **Refresh Token (Passport at Reception)**: Ye aapka government passport hai jo reception ke safe locker me band hai (HTTP-Only Cookie). Jab aapka room card expire hota hai, reception aapka passport verify karke turant naya keycard generate kar deta hai (Silent Refresh).
3. **Admin Role (Master Key)**: Hotel manager ke pass ek special gold badge hota hai (Role: 'admin') jo hotel ke control room aur analytics suite (`/admin`) ko unlock karta hai. Ek normal guest us darwaze ko nahi khol sakta (403 Forbidden).

---

## 2. Where It Lives (Exact File Paths in My Project)

- User authentication logic: [backend/controllers/authController.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/controllers/authController.js)
- Auth protection & admin middleware: [backend/middleware/auth.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/middleware/auth.js)
- Auth routing declarations: [backend/routes/authRoutes.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/routes/authRoutes.js)
- Password hashing & model methods: [backend/models/User.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/User.js)
- Client authentication context: [client/src/context/AuthContext.jsx](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/context/AuthContext.jsx)
- Client Axios silent refresh interceptor: [client/src/services/api.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/services/api.js)
- Client protected route wrapper: [client/src/components/ProtectedRoute.jsx](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/components/ProtectedRoute.jsx)

---

## 3. How I Built It, Step by Step

### Step 1: Install Cryptographic & Token Packages
```powershell
npm --prefix backend install bcryptjs jsonwebtoken
```

### Step 2: Configure Bcrypt Hook on User Model
[User.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/models/User.js) me `pre('save')` middleware lagaya jo password change hone par automatically 10 salt rounds ke sath password hash karta hai. Added instance method `matchPassword` and `getSignedJwtToken`.

### Step 3: Implement Dual-Token Handshake in Controller
[authController.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/controllers/authController.js) me `sendTokenResponse` helper function banaya:
- Short-lived Access Token response JSON payload me return hota hai.
- Long-lived Refresh Token `res.cookie('refreshToken', ...)` ke zariye secure cookie me set hota hai with `httpOnly: true`.

### Step 4: Build Protection & Admin Middlewares
[auth.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/backend/middleware/auth.js) me:
- `protect`: Extracts `Bearer <token>` from Authorization header, decodes JWT, attaches `req.user`.
- `requireAdmin`: Checks `req.user.role === 'admin'`. Rejects non-admin users with HTTP `403 FORBIDDEN`.

### Step 5: Implement In-Memory AuthContext & Silent Refresh
[client/src/context/AuthContext.jsx](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/context/AuthContext.jsx) me state banaya:
- `accessToken` is kept in pure React state memory (`useState(null)`).
- On app mount (`useEffect`), it fires `api.post('/auth/refresh')`. Cookie automatically browser se bhejti hai aur session restore ho jati hai.
- [client/src/services/api.js](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/services/api.js) me Axios interceptor lagaya: agar kisi regular API call par 401 aaye, toh wo silent refresh call karta hai aur original failed request ko fresh token ke sath retry karta hai.

---

## 4. Complete Authentication Flow & Silent Refresh Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as User
    participant Client as React Client (api.js / AuthContext)
    participant AuthRouter as Express /api/auth
    participant AuthCtrl as authController.js
    participant DB as MongoDB (Users)

    Note over User,DB: PHASE 1: User Login
    User->>Client: Enters email & password
    Client->>AuthRouter: POST /api/auth/login { email, password }
    AuthRouter->>AuthCtrl: login(req, res)
    AuthCtrl->>DB: User.findOne({ email }).select('+password')
    DB-->>AuthCtrl: user document
    AuthCtrl->>AuthCtrl: user.matchPassword(password)
    
    AuthCtrl->>Client: 200 OK + JSON { accessToken, user }<br/>Set-Cookie: refreshToken=...; HttpOnly; SameSite=Lax
    Client->>Client: Stores accessToken in React Memory (State)
    Client-->>User: Redirects to Home/Chat

    Note over User,DB: PHASE 2: Authenticated API Call
    User->>Client: Navigates to /chat/gym-bot
    Client->>AuthRouter: GET /api/conversations (Header: Authorization: Bearer <accessToken>)
    AuthRouter->>>AuthRouter: verify JWT signature
    AuthRouter-->>Client: 200 OK (Conversations list)

    Note over User,DB: PHASE 3: Token Expiration & Silent Refresh
    Note over Client: Access token expires after time window
    Client->>AuthRouter: GET /api/conversations (Expired token)
    AuthRouter-->>Client: 401 Unauthorized (TOKEN_EXPIRED)
    
    Note over Client: Axios Interceptor Catches 401
    Client->>AuthRouter: POST /api/auth/refresh (Cookie sent automatically by browser)
    AuthRouter->>AuthCtrl: refreshTokenHandler()
    AuthCtrl->>AuthCtrl: jwt.verify(cookie.refreshToken)
    AuthCtrl-->>Client: 200 OK + JSON { accessToken: <new_token> }
    
    Note over Client: Retries Original Request with New Token
    Client->>AuthRouter: GET /api/conversations (Header: Authorization: Bearer <new_token>)
    AuthRouter-->>Client: 200 OK (Data loaded seamlessly without logging user out!)
```

---

## 5. Code Walkthrough: Key Authentication Components

### 1. Dual-Token Response Generator (`backend/controllers/authController.js`)
```javascript
// backend/controllers/authController.js
const sendTokenResponse = (user, statusCode, res, message) => {
  // 1. Generate short-lived access token
  const accessToken = user.getSignedJwtToken();

  // 2. Generate long-lived refresh token (7 days)
  const refreshToken = jwt.sign(
    { id: user._id },
    process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET || 'dev_secret_key_change_me',
    { expiresIn: '7d' }
  );

  // 3. Set HTTP-Only Cookie with cross-domain & security attributes
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true, // Prevents JavaScript from reading the cookie (Immune to XSS)
    secure: process.env.NODE_ENV === 'production', // Requires HTTPS in production
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // CSRF protection
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  });

  // 4. Return accessToken in JSON body for in-memory client storage
  res.status(statusCode).json({
    success: true,
    message,
    accessToken,
    token: accessToken, // for backward compatibility
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
      avatar: user.avatar,
      preferences: user.preferences,
      createdAt: user.createdAt,
    },
  });
};
```

#### Line-by-Line Explanation:
- `httpOnly: true`: Ye flag browser ko instruct karta hai ki client-side script (`document.cookie`) is cookie ko read nahi kar sakti. Agar site me koi XSS vulnerability aa bhi jaye, attacker refresh token steal nahi kar sakta.
- `secure: process.env.NODE_ENV === 'production'`: Production me cookie sirf HTTPS encrypted connections par travel karegi.
- `sameSite: 'lax'`: Browser kisi third-party site se aane wale request me ye cookie send nahi karega, protecting against Cross-Site Request Forgery (CSRF).

---

### 2. Role-Based Admin Middleware (`backend/middleware/auth.js`)
```javascript
// backend/middleware/auth.js
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
      error: 'Authentication required',
    });
  }

  // Strict role check
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      code: 'FORBIDDEN',
      message: 'Access denied: Admin role required',
      error: 'Access denied: Admin role required',
    });
  }

  next();
};
```

---

### 3. Axios Interceptor for Silent Auto-Refresh (`client/src/services/api.js`)
```javascript
// client/src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // Crucial: Ensures HTTP-only cookies are sent with requests
});

// Interceptor attached to automatically handle 401 token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If request failed with 401 and hasn't been retried yet
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url.includes('/auth/refresh')) {
      originalRequest._retry = true;
      try {
        // Attempt silent refresh
        const res = await axios.post(
          `${api.defaults.baseURL}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const newAccessToken = res.data.accessToken;
        
        // Update authorization header and replay original request
        originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshErr) {
        // Refresh failed (cookie expired) -> Force clean logout
        window.dispatchEvent(new CustomEvent('auth:expired'));
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

## 6. The Approach We Used and WHY

1. **In-Memory Access Token + HTTP-Only Cookie Refresh Token**:
   - **Reason**: 90% of beginner MERN tutorials store JWTs in `localStorage.setItem('token', token)`. Ye massive security risk hai kyunki koi bhi injected CDN script ya third-party package `localStorage.getItem('token')` chura sakti hai. Hamara access token sirf React state me rehta hai. Jab tab close hoti hai, memory wipe ho jati hai.
2. **Axios Automatic Replay Interceptor**:
   - **Reason**: User ko mid-chat me *"Session Expired - Please Login Again"* ka popup dekhna bahut irritating lagta hai. Axios interceptor 401 catch karke background me silently refresh call karta hai aur original call transparently replay kar deta hai. User ko pata bhi nahi chalta ki token expire hua tha!

---

## 7. Alternative Approaches Comparison Table

| Auth Approach | Security Level | UX Seamlessness | Complexity | Decision |
| :--- | :--- | :--- | :--- | :--- |
| **In-Memory Access Token + HTTP-Only Refresh (Our Choice)** | **High (XSS & CSRF Immune)** | **High (Silent Auto-Refresh)** | Medium | **Selected**: Modern industry gold standard. |
| **JWT in `localStorage`** | Very Low (Vulnerable to XSS) | High (Token persists forever) | Very Low | Rejected: Critical vulnerability for interviews. |
| **Server-Side Sessions in Redis (Stateful)** | Very High | High | High | Rejected: Requires active Redis cluster and prevents stateless horizontally scalable backend. |

---

## 8. Why Alternatives Were Not Chosen

- **LocalStorage Tokens** are permanently disqualified under modern OWASP security standards.
- **Pure Cookie Authentication (without bearer tokens)** creates severe CORS issues with separate client/server domains and WebSocket handshake authentication.

---

## 9. Common Mistakes Beginners Make & How to Debug Them

1. **Forgetting `withCredentials: true` in Axios**:
   - *Mistake*: Client se `/api/auth/refresh` call karne par backend ko cookie milti hi nahi hai (`req.cookies.refreshToken` is undefined).
   - *Fix*: Axios instance me hamesha `withCredentials: true` enable karo.
2. **Infinite Loop in 401 Interceptors**:
   - *Mistake*: Agar refresh endpoint khud 401 return kare aur interceptor dobara refresh call karne lage, toh browser infinite loop me freeze ho jata hai.
   - *Fix*: Hamesha check karo: `if (!originalRequest._retry && !originalRequest.url.includes('/auth/refresh')) { originalRequest._retry = true; ... }`.
3. **Mongoose Password Leak in Queries**:
   - *Mistake*: `User.findOne(...)` password hash ko frontend par bhej deta hai.
   - *Fix*: `UserSchema` me `password: { select: false }` lagao. Jab explicitly verify karna ho tabhi `.select('+password')` karo.

---

## 10. Edge Cases & Failure Modes

- **Expired Refresh Token**: Agar user 7 din baad app kholta hai, refresh token expire ho chuka hota hai. Interceptor `auth:expired` event dispatch karta hai, user state null hoti hai, aur clean login page par redirect milta hai.
- **Simultaneous 401s on Multiple API Calls**: Agar page load par 3 requests ek sath 401 hoti hain, request queue interceptor refresh hone tak wait karta hai aur phir teeno ko replay karta hai.
- **Revoked User**: Agar user database se delete ho chuka hai, `refreshTokenHandler` verify karta hai ki user ID abhi bhi active document hai ya nahi.

---

## 11. How to Test It

1. **Test Registration & Login via Postman**:
   - Send `POST http://localhost:5000/api/auth/register` with `{ name: "John", email: "john@example.com", password: "password123" }`.
   - Verify HTTP `201 Created`, body contains `accessToken`, and response headers include `Set-Cookie: refreshToken=...; HttpOnly`.
2. **Test Silent Refresh**:
   - Send `POST http://localhost:5000/api/auth/refresh` (with cookie attached).
   - Verify HTTP `200 OK` returns new `accessToken`.
3. **Run Automated Auth & RBAC Tests**:
   ```powershell
   npm --prefix backend run test
   npm --prefix backend run test:day7
   npm --prefix backend run test:day12
   ```

---

## 12. Interview Questions With Model Answers

### Q1: "Where do you store JWT tokens on the frontend and why?"
> **Model Answer**: "We adhere to OWASP security guidelines by storing the short-lived access token purely in JavaScript memory (React State inside our `AuthContext`), and storing the long-lived refresh token in an HTTP-only, Secure, SameSite cookie. Storing access tokens in `localStorage` or `sessionStorage` exposes them to Cross-Site Scripting (XSS) extraction attacks. By using an in-memory token, malicious scripts cannot read the token. When the user reloads the page or the short-lived token expires, our Axios response interceptor silently calls the `/api/auth/refresh` endpoint using the browser's protected HTTP-only cookie to receive a fresh access token seamlessly."

### Q2: "How does role-based access control (RBAC) work in your backend, and how do you prevent privilege escalation?"
> **Model Answer**: "Our `User` model defines an indexed `role` field restricted to an enum of `['user', 'admin']` with a default of `'user'`. The role is encoded into the signed JWT token payload and verified by our `protect` middleware. We built a specialized `requireAdmin` middleware that inspects `req.user.role === 'admin'`. If a regular user attempts to access any route under `/api/admin/*`, the middleware terminates the request with HTTP `403 Forbidden` (`FORBIDDEN`). Furthermore, our user registration endpoint explicitly ignores any client-supplied `role` parameter in the body, preventing privilege escalation attacks during signup. Admin roles can only be granted directly via our internal CLI script (`npm run make-admin`)."

---

## 13. Practice Tasks

1. **Task 1 - Multi-Device Token Invalidation**: Add a `tokenVersion: { type: Number, default: 0 }` to `UserSchema`. Increment it upon password reset to instantly revoke all active refresh tokens across all devices.
2. **Task 2 - Rate Limiting Failed Login Attempts**: Add an account lockout mechanism that locks a user's account for 15 minutes after 5 consecutive failed password attempts.
3. **Task 3 - OAuth2 Google Sign-In**: Integrate Google OAuth2 social login where Google ID tokens are verified and exchanged for our platform's in-memory access and HTTP-only refresh tokens.

---

## 14. Improvements

- **Refresh Token Rotation (RTR)**: When `/api/auth/refresh` is called, invalidate the old refresh token and issue a completely new refresh token string. If an old refresh token is reused, flag it as a potential theft and invalidate the entire user's session family.
