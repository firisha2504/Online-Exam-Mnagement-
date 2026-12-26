# AUTHENTICATION GUIDE
## Online Examination System

**Document Version:** 1.0  
**Date:** December 21, 2026  
**Phase:** Phase 6 - Authentication Implementation

---

## 1. OVERVIEW

This document describes the authentication and authorization system implemented for the Online Examination System.

### Key Features

- ✅ Amazon Cognito for user authentication
- ✅ JWT token-based authentication
- ✅ Role-based access control (RBAC)
- ✅ Protected routes (frontend)
- ✅ Protected endpoints (backend)
- ✅ Automatic token refresh
- ✅ Session management

---

## 2. ARCHITECTURE

### Authentication Flow

```
1. User Registration:
   Register Page → authService.register()
   → Cognito AdminCreateUser
   → Create user in DynamoDB
   → Send verification email
   → Redirect to login

2. User Login:
   Login Page → authService.login()
   → Cognito Authentication
   → Receive JWT tokens (access, ID, refresh)
   → Store tokens in localStorage
   → Update AuthContext
   → Redirect to dashboard

3. Protected API Request:
   Component → api.ts (axios)
   → Add Authorization: Bearer {token}
   → API Gateway
   → Cognito Authorizer (validates JWT)
   → Lambda function
   → requireAuth() middleware
   → Extract user from claims
   → Execute business logic
   → Return response

4. Token Expiration:
   API request → 401 Unauthorized
   → Interceptor catches error
   → Clear tokens
   → Redirect to login
```

### Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                       FRONTEND                              │
│                                                             │
│  ┌──────────────┐    ┌──────────────┐   ┌──────────────┐  │
│  │ Login Page   │───→│ AuthContext  │←──│ App.tsx      │  │
│  │ Register Page│    │  (useAuth)   │   │ (Routes)     │  │
│  │ ForgotPw Page│    └──────────────┘   └──────────────┘  │
│  └──────────────┘           │                              │
│                              │                              │
│  ┌──────────────────────────▼────────────────────────────┐ │
│  │          authService (localStorage)                   │ │
│  └──────────────────────────┬────────────────────────────┘ │
│                              │                              │
│  ┌──────────────────────────▼────────────────────────────┐ │
│  │          api.ts (axios + interceptors)                │ │
│  └──────────────────────────┬────────────────────────────┘ │
└──────────────────────────────┼──────────────────────────────┘
                               │ HTTPS + JWT
┌──────────────────────────────▼──────────────────────────────┐
│                     AWS API GATEWAY                         │
│                                                             │
│  ┌────────────────────────────────────────────────────┐   │
│  │      Cognito Authorizer (JWT Validation)           │   │
│  └────────────────────────────────────────────────────┘   │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                      AWS LAMBDA                             │
│                                                             │
│  ┌────────────────────────────────────────────────────┐   │
│  │   requireAuth() → Extract user from claims          │   │
│  │   requireRole() → Check user role                   │   │
│  │   userRepository → Get/update user data             │   │
│  └────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. BACKEND IMPLEMENTATION

### 3.1 Middleware

#### authMiddleware.ts

```typescript
import { requireAuth } from '../middleware/authMiddleware';

// In Lambda function:
const authUser = requireAuth(event);
// Returns: { userId, email, emailVerified, cognitoUsername }
```

#### roleMiddleware.ts

```typescript
import { requireRole, requireAdministrator } from '../middleware/roleMiddleware';

// Require specific role:
requireRole(user, 'ADMINISTRATOR');

// Require any role:
requireAnyRole(user, ['INSTRUCTOR', 'ADMINISTRATOR']);

// Convenience methods:
requireAdministrator(user);
requireInstructor(user);
requireStudent(user);
```

### 3.2 User Repository

```typescript
import { userRepository } from '../repositories/UserRepository';

// Get user by ID
const user = await userRepository.getUserById(userId);

// Create user
const newUser = await userRepository.createUser({
  userId,
  cognitoId,
  email,
  firstName,
  lastName,
  role: 'STUDENT',
});

// Update user
const updated = await userRepository.updateUser(userId, {
  firstName: 'John',
  lastName: 'Doe',
});

// Get users by role
const { users } = await userRepository.getUsersByRole('STUDENT');
```

### 3.3 Cognito Service

```typescript
import { cognitoService } from '../services/CognitoService';

// Create Cognito user
const { userId, cognitoUsername } = await cognitoService.createUser({
  email: 'user@example.com',
  firstName: 'John',
  lastName: 'Doe',
  role: 'STUDENT',
  temporaryPassword: 'TempPass123!',
});

// Disable user
await cognitoService.disableUser(username);

// Enable user
await cognitoService.enableUser(username);
```

---

## 4. FRONTEND IMPLEMENTATION

### 4.1 AuthContext

```typescript
import { useAuth } from '../context/AuthContext';

function MyComponent() {
  const { user, loading, isAuthenticated, login, logout } = useAuth();

  if (loading) return <div>Loading...</div>;
  
  if (!isAuthenticated) return <div>Please login</div>;

  return <div>Welcome {user.firstName}!</div>;
}
```

### 4.2 Protected Routes

```typescript
// Require authentication
<Route element={<PrivateRoute />}>
  <Route path="/dashboard" element={<Dashboard />} />
</Route>

// Require specific role
<Route element={<RoleRoute allowedRoles={['ADMINISTRATOR']} />}>
  <Route path="/admin" element={<AdminPanel />} />
</Route>
```

### 4.3 Auth Service

```typescript
import { authService } from '../services/auth.service';

// Login
await authService.login({
  email: 'user@example.com',
  password: 'password123',
});

// Register
await authService.register({
  email: 'newuser@example.com',
  password: 'Password123!',
  firstName: 'Jane',
  lastName: 'Doe',
});

// Logout
authService.logout();

// Get current user
const user = await authService.getCurrentUser();

// Check if authenticated
if (authService.isAuthenticated()) {
  // User is logged in
}
```

---

## 5. API ENDPOINTS

### GET /me

**Description**: Get current authenticated user's profile

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "data": {
    "userId": "123e4567-e89b-12d3-a456-426614174000",
    "email": "john.doe@university.edu",
    "firstName": "John",
    "lastName": "Doe",
    "role": "STUDENT",
    "isActive": true,
    "emailVerified": true,
    "createdAt": "2026-09-01T00:00:00Z"
  }
}
```

---

## 6. SECURITY CONSIDERATIONS

### 6.1 Token Security

- ✅ **JWT Tokens**: Cryptographically signed by Cognito
- ✅ **HTTPS Only**: All communication over HTTPS
- ✅ **Token Expiration**: Access tokens expire after 1 hour
- ✅ **Refresh Tokens**: Valid for 30 days
- ✅ **Automatic Logout**: On token expiration or 401 errors

### 6.2 Password Security

- ✅ **Cognito Managed**: Passwords never stored in our database
- ✅ **Strong Requirements**:
  - Minimum 8 characters
  - At least 1 uppercase letter
  - At least 1 lowercase letter
  - At least 1 number
  - At least 1 special character
- ✅ **Bcrypt Hashing**: Automatically handled by Cognito

### 6.3 Authorization Security

- ✅ **Backend Validation**: All role checks on backend
- ✅ **Never Trust Frontend**: Role enforcement in Lambda
- ✅ **API Gateway Authorizer**: JWT validated before Lambda execution
- ✅ **DynamoDB Access**: Users can only access their own data

---

## 7. TESTING

### 7.1 Manual Testing

#### Test User Registration:
1. Navigate to `/register`
2. Fill in registration form
3. Verify validation works
4. Submit form
5. Check email for verification
6. Verify user created in Cognito
7. Verify user created in DynamoDB

#### Test Login:
1. Navigate to `/login`
2. Enter credentials
3. Verify successful login
4. Check localStorage for tokens
5. Verify redirect to dashboard
6. Verify AuthContext updated

#### Test Protected Routes:
1. While logged out, try to access `/dashboard`
2. Verify redirect to `/login`
3. Login
4. Verify access to `/dashboard`
5. Logout
6. Verify redirect to `/login`

#### Test Token Expiration:
1. Login
2. Manually expire token (or wait 1 hour)
3. Make API request
4. Verify automatic logout
5. Verify redirect to login with session expired message

### 7.2 Integration Testing

```bash
# Test authentication flow
npm run test:auth

# Test protected endpoints
npm run test:protected

# Test role-based access
npm run test:roles
```

---

## 8. DEPLOYMENT

### 8.1 Deploy Cognito User Pool

```bash
# Build and deploy SAM template
sam build
sam deploy

# Note the outputs:
# - CognitoUserPoolId
# - CognitoClientId
```

### 8.2 Update Environment Variables

```bash
# Backend (.env)
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx

# Frontend (.env)
VITE_COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 8.3 Deploy Lambda Function

```bash
# Deploy getCurrentUser function
sam deploy

# Test the endpoint
curl -H "Authorization: Bearer {token}" \
  https://api-gateway-url/dev/me
```

---

## 9. TROUBLESHOOTING

### Issue: 401 Unauthorized

**Causes**:
- Invalid token
- Expired token
- Missing Authorization header
- Cognito configuration mismatch

**Solutions**:
- Check token in localStorage
- Verify token format: "Bearer {token}"
- Check Cognito User Pool ID
- Verify API Gateway authorizer configuration

### Issue: User not found in database

**Causes**:
- User created in Cognito but not in DynamoDB
- cognitoId mismatch

**Solutions**:
- Ensure user creation is atomic
- Use Cognito sub as userId
- Check userRepository.createUser()

### Issue: Role-based access not working

**Causes**:
- Role not stored in DynamoDB
- Role validation logic error
- Frontend role check bypassed

**Solutions**:
- Always validate role on backend
- Never trust frontend role information
- Check requireRole() middleware

---

## 10. BEST PRACTICES

### 10.1 Security

- ✅ Always validate on backend
- ✅ Never store sensitive data in localStorage
- ✅ Use HTTPS in production
- ✅ Implement rate limiting
- ✅ Log authentication attempts
- ✅ Monitor for suspicious activity

### 10.2 User Experience

- ✅ Clear error messages
- ✅ Loading states during authentication
- ✅ Remember me functionality
- ✅ Password strength indicator
- ✅ Email verification reminders

### 10.3 Development

- ✅ Use TypeScript for type safety
- ✅ Centralize auth logic
- ✅ Reusable middleware
- ✅ Comprehensive error handling
- ✅ Logging for debugging

---

## 11. FUTURE ENHANCEMENTS

**Phase 7+**:
- ⏳ MFA (Multi-Factor Authentication)
- ⏳ Social login (Google, Facebook)
- ⏳ Remember me functionality
- ⏳ Session timeout warnings
- ⏳ Account lockout after failed attempts
- ⏳ IP-based restrictions
- ⏳ Audit logs for authentication events

---

## DOCUMENT APPROVAL

**Status**: Complete

**Phase**: 6 - Authentication

**Prepared By**: Kiro AI Agent  
**Date**: December 21, 2026

---

**END OF AUTHENTICATION GUIDE**
