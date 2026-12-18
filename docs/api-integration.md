# API Integration Contract

Set `NEXT_PUBLIC_API_URL` to the backend origin, for example `http://localhost:8000`.

## Authentication endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/register` | Register a user and send a verification OTP |
| POST | `/api/v1/auth/verifyEmail` | Verify registration email with OTP |
| POST | `/api/v1/auth/google` | Login with Google |
| POST | `/api/v1/auth/forgotPassword` | Send password reset OTP |
| POST | `/api/v1/auth/resetPassword` | Reset password using OTP |
| POST | `/api/v1/auth/login` | Login with email/password |
| POST | `/api/v1/auth/logout` | Logout current session |
| POST | `/api/v1/auth/logoutAllDevices` | Logout all sessions |
| POST | `/api/v1/auth/refreshToken` | Refresh the access/session |
| GET | `/api/v1/auth/getMe` | Read the authenticated profile |
| GET | `/` | Backend health/status |

## Session behavior

- Requests include `credentials: "include"`.
- The API client retries one eligible request after a successful refresh.
- Simultaneous 401 responses share a single refresh promise.
- Refresh loops are prevented for the refresh endpoint.
- Logout clears active organization state and React auth state.
- Refresh/access tokens must remain HttpOnly and must not be stored in local/session storage.

## Response compatibility

The frontend currently extracts `getMe` and login users from a direct user object or `user` / `data.user` wrappers. Backend response field names for role, permissions, and organizations must match the frontend types or be mapped in `src/features/auth/services/auth.api.ts`.

## Undocumented surfaces

Organization, department, team, member, recruitment, interview, reporting, and platform-settings endpoints were not provided. These screens are secured but do not send guessed API requests. Before production integration, add typed services and TanStack Query hooks for each approved backend contract.
