export const REFRESH_COOKIE = "refresh_token";

const sameSite = (process.env.COOKIE_SAME_SITE || "strict").toLowerCase();

// httpOnly: page scripts can't read it, so an XSS bug can't steal it.
// path: the browser sends it only to the auth routes (mounted at /api/auth in main.js).
// SameSite "none" (frontend and API on different sites) is only allowed with secure.
const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" || sameSite === "none",
  sameSite,
  path: "/api/auth",
};

// Without "remember me" it's a session cookie, gone when the browser closes.
export const setRefreshCookie = (res, token, { remember_me, expires_at }) => {
  res.cookie(
    REFRESH_COOKIE,
    token,
    remember_me
      ? { ...refreshCookieOptions, expires: expires_at }
      : refreshCookieOptions
  );
};

export const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
};
