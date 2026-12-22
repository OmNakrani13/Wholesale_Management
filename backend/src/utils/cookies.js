export const REFRESH_COOKIE = "refresh_token";

const sameSite = (process.env.COOKIE_SAME_SITE || "strict").toLowerCase();

// httpOnly so XSS can't read it, and only sent to /api/auth
// SameSite "none" (frontend on another site) needs secure
const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" || sameSite === "none",
  sameSite,
  path: "/api/auth",
};

// no remember me -> session cookie, gone when the browser closes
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
