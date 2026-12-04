# 09. Frontend Architecture, Security State & Custom Hooks

---

## 1. What is this Feature? (Kya hai yeh feature?)

Frontend Architecture hamare single-page application (SPA) ka foundation hai jo React 18, Vite, Tailwind CSS, aur React Router par built hai. Iska primary objective hai: **Bank-grade client security** ensure karna, robust authentication state maintain karna, seamless silent token refreshes execute karna bina user ko notice huye, aur reusable custom hooks ke through complex asynchronous UI states (chat streaming, WebSocket events, theme toggling, multi-bot routing) ko cleanly manage karna. Is architecture ka sabse bada hallmark yeh hai ki **JWT Access Token ko kabhi bhi browser ke `localStorage` ya `sessionStorage` me store nahi kiya jaata**; yeh strictly in-memory variable me rehta hai taaki application Cross-Site Scripting (XSS) token theft attacks se 100% immune rahe.

### Real-life Analogy
Sochiye ek **VIP Club Entry with a Secret Stamp & Plastic Badge**:
- **LocalStorage (Plastic Badge on Shirt):** Agar aap apna ID badge shirt par laga kar bheed me ghumte ho, toh koi bhi jebkatra (malicious XSS script) aakar use chura sakta hai.
- **In-Memory Token (Hand Stamp visible only under UV light):** Jab tak aap club ke andar ho, security guard aapko pehchanta hai. Jaise hi aap club se bahar aakar kapde badalte ho (page reload), stamp gayab ho jaata hai.
- **Silent Refresh (Biometric Fingerprint in Cookie):** Reload ke baad entry gate par aapka biometric scan (HTTP-Only Secure Cookie) check hota hai jo browser automatic backend ko bhejta hai. Backend verify karke aapke haath par turant naya stamp laga deta hai (Silent Refresh), bina aapse dobara passport maange.

---

## 2. Where it Lives (Project me kahan hai?)

- **Axios HTTP Client & Interceptors:** [`client/src/services/api.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/services/api.js)
  - In-memory `let inMemoryAccessToken = null`.
  - Request Interceptor: In-memory token ko `Authorization: Bearer <token>` header me inject karta hai.
  - Response Interceptor: 401 error par single refresh call lock karta hai, concurrent requests ko queue karta hai, aur refresh ke baad unhe automatically replay karta hai.
- **Authentication Context:** [`client/src/context/AuthContext.jsx`](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/context/AuthContext.jsx)
  - `user`, `accessToken`, `loading`, `login()`, `signup()`, `logout()`, silent refresh on mount.
- **Theme Context:** [`client/src/context/ThemeContext.jsx`](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/context/ThemeContext.jsx)
  - Dark/Light toggle, `document.documentElement` class sync, backend preferences sync.
- **Custom Hooks:**
  - [`client/src/hooks/useAuth.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/hooks/useAuth.js): Context consumer.
  - [`client/src/hooks/useSocket.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/hooks/useSocket.js): Socket connection lifecycle synced with token changes.
  - [`client/src/hooks/useChat.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/hooks/useChat.js): Real-time chat state orchestrator.
  - [`client/src/hooks/useTheme.js`](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/hooks/useTheme.js): Theme consumer.
- **Route Protection:** [`client/src/components/ProtectedRoute.jsx`](file:///d:/Wishwas_Office_Work/AI-Chatbots/client/src/components/ProtectedRoute.jsx)

---

## 3. How I Built It, Step by Step (Kaise banaya?)

### Step 1: Initialize Modern SPA Stack (Vite + Tailwind)
React application ko fast HMR (Hot Module Replacement) ke liye Vite par setup kiya. Dark-mode support ke liye Tailwind me `darkMode: 'class'` configure kiya.

### Step 2: Implement In-Memory Token Architecture
`api.js` ke andar module-scoped variable `let inMemoryAccessToken = null;` define kiya. Getter/setter methods (`getAccessToken`, `setAccessToken`) export kiye. Isse koi bhi browser extension ya XSS script `window.localStorage` ko scan karke token access nahi kar sakti.

### Step 3: Implement Axios 401 Response Interceptor with Request Queueing
Jab access token 15 minutes baad expire hota hai, toh simultaneous API calls (e.g. conversation list aur user profile) ek saath 401 throw kar sakti hain. Iske liye `isRefreshing` boolean flag aur `failedQueue` array banaya:
- Pehli request refresh process start karti hai.
- Baaki parallel requests queue me wait karti hain.
- Naya token aate hi saari queued requests automatically resolve ho kar server ko replay ho jaati hain.

### Step 4: Build AuthContext with Mount-time Silent Refresh
Browser reload hone par React state wipe ho jaati hai. User ko login screen par redirect karne ke bajaye `useEffect` ke andar silent call `api.post('/auth/refresh')` run hoti hai. Browser automatically HTTP-Only refresh cookie send karta hai. Agar cookie valid hai, toh state silently hydrate ho jaati hai with `user` and `accessToken`.

### Step 5: Encapsulate Business Logic into Custom Hooks
React components ko clean rakhne ke liye saara complex state logic hooks me shift kiya:
- `useSocket`: Auth state ke saath Socket.io connect/disconnect aur reconnect sync karta hai.
- `useChat`: Conversation selection, auto-scroll, live token accumulation, message ratings, aur cancel stream handle karta hai.

---

## 4. Complete Flow Explained (Silent Refresh & Request Replay)

```mermaid
sequenceDiagram
    autonumber
    actor User as User Action (e.g. Open Chat)
    participant Component as ChatWindow Component
    participant Axios as Axios Instance (api.js)
    participant AuthCtx as AuthContext.jsx
    participant Backend as Express Server (/api)

    User->>Component: Mounts page / Sends request
    Component->>Axios: api.get('/conversations')
    Axios->>Backend: GET /conversations (Header: Expired Bearer Token)
    Backend-->>Axios: HTTP 401 Unauthorized

    Note over Axios: Response Interceptor Triggers
    Axios->>Axios: Check: error.status === 401 && !request._retry
    Axios->>Axios: Set isRefreshing = true, mark originalRequest._retry = true
    
    par Concurrent Request Arrival
        Component->>Axios: api.get('/bots')
        Axios->>Axios: isRefreshing is true -> push to failedQueue
    end

    Axios->>Backend: POST /auth/refresh (Sends HTTP-Only Cookie automatically)
    Backend-->>Axios: HTTP 200 OK { accessToken: "fresh_jwt_xyz" }
    
    Axios->>Axios: setAccessToken("fresh_jwt_xyz")
    Axios->>AuthCtx: Update state token
    Axios->>Axios: processQueue(fresh_jwt_xyz)
    
    Note over Axios,Backend: Automatic Request Replay
    Axios->>Backend: Replay GET /conversations (Header: Bearer fresh_jwt_xyz)
    Axios->>Backend: Replay GET /bots (Header: Bearer fresh_jwt_xyz)
    Backend-->>Component: 200 OK with Data! (User sees zero disruption)
```

---

## 5. Code Walkthrough (Key Code Explained Line-by-Line)

### A. In-Memory Token & Axios Request Interceptor
File: `client/src/services/api.js`

```javascript
// In-memory token storage (NOT in localStorage, per Day 7 specification)
let inMemoryAccessToken = null;
let onAuthFailedCallback = null;

export const setAccessToken = (token) => {
  inMemoryAccessToken = token;
};

export const getAccessToken = () => inMemoryAccessToken;

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Crucial: Send HTTP-only refresh cookies with cross-site requests
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach in-memory access token to every request
api.interceptors.request.use(
  (config) => {
    if (inMemoryAccessToken) {
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);
```
**Explanation:**
- `let inMemoryAccessToken = null`: Javascript closure memory me token store rehta hai. Browser ke DevTools Application tab me koi token inspect nahi ho sakta.
- `withCredentials: true`: Yeh ensure karta hai ki browser refresh token wale HTTP-Only cookie ko CORS requests ke saath include kare.
- `api.interceptors.request.use`: Har outgoing HTTP call se pehle automatically header inject karta hai. Developer ko component me baar-baar manual headers likhne ki jarurat nahi hoti.

---

### B. Axios Response Interceptor with Concurrent Queueing
File: `client/src/services/api.js`

```javascript
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Trigger refresh only on 401, not retried yet, and not auth routes
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      if (isRefreshing) {
        // Queue concurrent calls while refresh is in progress
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await api.post('/auth/refresh');
        const newAccessToken = res.data.accessToken || res.data.token;
        setAccessToken(newAccessToken);
        processQueue(null, newAccessToken);

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest); // Replay original request!
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        setAccessToken(null);
        if (typeof onAuthFailedCallback === 'function') {
          onAuthFailedCallback(); // Triggers logout in AuthContext
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
```
**Explanation:**
- `isRefreshing`: Race conditions prevent karta hai. Agar ek saath 4 requests 401 deti hain, toh server par 4 refresh calls nahi jaati, sirf **1 single refresh request** execute hoti hai.
- `failedQueue`: Baaki 3 requests Promise ke roop me pause ho jaati hain. Jaise hi refresh succeed hota hai, `processQueue()` unhe resolve karke fresh token ke sath replay kar deta hai.
- `originalRequest._retry = true`: Infinite 401 loop prevention guard. Agar refresh hone ke baad bhi request 401 de, toh yeh dobara refresh nahi karega balki cleanly fail karega.

---

### C. AuthContext Silent Refresh on Mount
File: `client/src/context/AuthContext.jsx`

```javascript
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Silent refresh on initial page load so user stays logged in after reload
  useEffect(() => {
    const trySilentRefresh = async () => {
      try {
        const res = await api.post('/auth/refresh');
        const accessToken = res.data.accessToken || res.data.token;
        setAccessToken(accessToken);
        setToken(accessToken);
        setUser(res.data.user);
      } catch (err) {
        // Not logged in or expired refresh cookie
        setAccessToken(null);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false); // Done checking auth status
      }
    };

    trySilentRefresh();
  }, []);
```
**Explanation:**
- `loading: true`: Jab tak `trySilentRefresh()` resolve nahi hota, ProtectedRoute blank ya spinner loader dikhata hai. Isse page reload karte waqt user ko login screen par jhatka (flicker) nahi lagta.

---

### D. Protected Route Guard
File: `client/src/components/ProtectedRoute.jsx`

```javascript
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoadingSkeleton />; // Prevents redirect flicker while verifying session
  }

  if (!isAuthenticated || !user) {
    // Preserve current location in redirect state so user returns here after login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
```
**Explanation:**
- `loading` check ensures that authentication verification finishes before making any routing decision.
- `state: { from: location }`: Agar user `/chat/coding-bot` par tha aur session expired tha, toh login ke baad user seedha usi coding bot chat par redirect ho jaata hai.

---

## 6. Why Access Token is Kept in Memory (Security Analysis)

| Storage Location | Vulnerable to XSS? | Vulnerable to CSRF? | Persists on Reload? | Production Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **`localStorage`** | **YES (FATAL)**: Any npm package or script can run `localStorage.getItem('token')` | No | Yes | **Unsafe for Enterprise Apps** |
| **`sessionStorage`** | **YES (FATAL)**: Accessible to JavaScript | No | Tab-scoped only | **Unsafe** |
| **JavaScript In-Memory Variable (Our Choice)** | **NO**: Not accessible in DOM, hidden in module scope | No | Resets on reload (Solved by Silent Refresh) | **Gold Standard for Modern SPAs** |
| **HTTP-Only, Secure, SameSite Cookie (Refresh Token)** | **NO**: Browser blocks JavaScript from reading `document.cookie` | **NO**: Neutralized by `SameSite: 'strict'` / `'lax'` | Yes | **Best for Refresh Token Lifecycle** |

**Conclusion:** Access token ko memory me rakhne aur Refresh token ko HTTP-Only cookie me rakhne se humne **XSS** aur **CSRF** dono attack vectors ko completely eliminate kar diya.

---

## 7. Custom Hooks Architecture

1. **`useAuth()`:**
   - Exposes: `{ user, accessToken, loading, login, signup, logout, isAuthenticated }`.
   - Simplifies authentication checks across navbar, chat pages, and forms.
2. **`useSocket()`:**
   - Manages connection lifecycle. Token change hote hi `updateSocketToken` trigger karta hai. Exposes `{ socket, isConnected, socketError }`.
3. **`useChat(botSlug)`:**
   - Giant state coordinator for conversations, messages, active bot slug, streaming tokens accumulation, thumbs up/down ratings, conversation renaming, conversation deletion, and stop generating.
4. **`useTheme()`:**
   - Manages dark/light theme state, syncs with `document.documentElement.classList`, persists in `localStorage` for guests, and saves to database user preferences (`PATCH /api/auth/preferences`) for logged-in users.

---

## 8. Common Mistakes & Beginner Bugs (How to Debug)

### 1. Flash of Login Screen on Page Refresh
- **Bug:** User logged in hai, par jaise hi page reload karta hai, aadhi second ke liye Login page flash hota hai aur phir Home page aata hai.
- **Reason:** `ProtectedRoute` me `loading` state check nahi kiya gaya tha, toh `isAuthenticated` initially `false` tha.
- **Fix:** `if (loading) return <Spinner />;` lagane se jab tak silent refresh complete nahi hota, route redirect block rehta hai.

### 2. Infinite Refresh Request Loop
- **Bug:** Agar `/api/auth/refresh` endpoint khud `401` return kar de, toh response interceptor dobara refresh call karta hai, resulting in an infinite loop that freezes the browser.
- **Fix:** Interceptor me condition lagayi gayi: `!originalRequest.url?.includes('/auth/refresh')`. Agar refresh call khud 401 hoti hai, toh interceptor retry nahi karta, seedha user ko logout karta hai.

### 3. Duplicate Refresh Calls on Simultaneous 401s
- **Bug:** Page khulte hi 3 API requests fail hui, toh network tab me 3 refresh calls dikhi.
- **Fix:** `isRefreshing` lock aur `failedQueue` implementation se ensure kiya ki sirf single refresh call execute ho.

---

## 9. Edge Cases & Failure Modes

1. **User Closes Tab Mid-Refresh:**
   - In-memory state browser memory clear hone par naturally garbage collect ho jaati hai without leaking memory.
2. **CORS Cookie Blocked in Cross-Origin Deployments:**
   - Agar frontend port 5173 par ho aur backend port 5000 par ho, toh browser cookies block kar sakta hai agar `withCredentials: true` aur backend par `credentials: true` enabled na ho. Hamari configuration me dono correctly aligned hain.
3. **Token Expiration During Active Real-time Streaming:**
   - WebSocket streaming ke waqt HTTP token expire ho sakta hai. Interceptor silent refresh background me chala kar naya token le aata hai aur `useSocket` use dynamically update kar deta hai bina socket disconnect huye.

---

## 10. How to Test It (Step-by-Step)

### Option 1: Test In-Memory Security
1. Open Browser DevTools (F12) -> Application Tab -> Local Storage & Session Storage.
2. Verify: **Koi access token ya JWT string store nahi ho rahi hai.**
3. Cookies tab check karein: `refreshToken` present hai with `HTTP-Only` checkbox marked.

### Option 2: Test Silent Refresh on Reload
1. Login with valid user credentials.
2. Hard reload the page (`Ctrl + Shift + R`).
3. Check Network Tab:
   - Request 1: `POST /api/auth/refresh` -> Status `200 OK`.
   - Request 2: `GET /api/conversations?bot=gym-bot` (Sends `Authorization: Bearer <new_token>`) -> Status `200 OK`.
   - UI stays logged in seamlessly!

---

## 11. Interview Questions & Model Answers

### Q1: Why should you NEVER store JWT access tokens in localStorage?
**Model Answer:**
> "Storing JWT tokens in `localStorage` exposes the application to **Cross-Site Scripting (XSS)** token theft. Any third-party script, injected markdown, or compromised npm package running inside the browser can execute `window.localStorage.getItem('token')` and exfiltrate the user's credential to an external server. By keeping the access token in **JavaScript memory (closure variable)**, the token cannot be accessed via the DOM or browser storage APIs. If an attacker injects a script, they cannot steal the token. We combine this with a refresh token stored in an **HTTP-Only, Secure, SameSite Cookie**, which the browser protects from all client-side JavaScript access."

### Q2: How do your Axios interceptors handle multiple simultaneous 401 errors?
**Model Answer:**
> "If multiple API requests fail with a 401 status simultaneously, firing multiple refresh requests would cause race conditions and invalidate rotating refresh tokens. We solve this using a **queueing locking pattern**:
> 1. The first 401 request sets `isRefreshing = true` and initiates a single `POST /api/auth/refresh` call.
> 2. Any subsequent concurrent 401 requests are pushed into a `failedQueue` array as pending Promises.
> 3. When the refresh call resolves with a new access token, we update our in-memory token, drain the queue by calling `processQueue()`, update their `Authorization` headers, and replay all queued requests. If the refresh fails, we reject the queue and log the user out."

### Q3: What is the purpose of the 'loading' state in AuthContext and how does it prevent route flicker?
**Model Answer:**
> "When a user refreshes the page, React initializes state synchronously, meaning `user` is initially `null` and `isAuthenticated` is `false`. If our `ProtectedRoute` checked authentication immediately, it would prematurely redirect the user to `/login` before the background silent refresh request could even reach the server. By introducing a `loading: true` state that remains active until `trySilentRefresh()` completes, the protected route renders a loading skeleton instead of redirecting. Once the silent refresh succeeds, `loading` becomes `false`, `user` is hydrated, and the protected page renders without any UI flicker or unwanted redirects."

---

## 12. Practice Tasks (Hands-on Exercises)

1. **Exercise 1 (Network Offline Banner):**
   - Window events `window.addEventListener('offline')` aur `'online'` ko capture karne ke liye `useNetworkStatus()` hook banayein aur app ke top par *"You are currently offline"* banner render karein.
2. **Exercise 2 (Axios Timeout Configuration):**
   - `api.js` me `timeout: 10000` (10 seconds) configure karein aur interceptor me `ECONNABORTED` timeout error catch karke user-friendly toast message display karein.
3. **Exercise 3 (Session Inactivity Auto-Logout):**
   - Ek inactivity timer hook banayein: agar user 30 minutes tak mouse move ya keypress na kare, toh automatically `logout()` call ho jaye.

---

## Improvements & Production Enhancements

- **TanStack React Query for Server State:** Conversations aur bot metadata ke caching, automated background refetching, aur optimistic UI updates ke liye TanStack Query integrate karna.
- **Service Worker Offline Caching:** Static assets aur bot metadata ko PWA service worker ke through cache karna for instant sub-100ms load times.
- **Content Security Policy (CSP):** `index.html` headers me strict CSP rules enable karna jo unauthorized external script injection ko browser level par block karein.
