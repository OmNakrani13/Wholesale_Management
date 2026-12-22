import crypto from "node:crypto";

import prisma from "../config/prisma.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// each refresh gets a fresh lifetime, so active users stay logged in
const SESSION_DAYS = Number(process.env.REFRESH_TOKEN_DAYS || 1);
const REMEMBER_DAYS = Number(process.env.REFRESH_TOKEN_REMEMBER_DAYS || 30);

// a just-replaced token from another tab or a reload is a race, not theft
const REUSE_GRACE_MS = 30 * 1000;

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const createRefreshToken = async (db, userId, { familyId, rememberMe }) => {
  const token = crypto.randomBytes(48).toString("base64url");

  const record = await db.refreshToken.create({
    data: {
      wholesaler_id: userId,
      token_hash: hashToken(token),
      family_id: familyId,
      remember_me: rememberMe,
      expires_at: new Date(
        Date.now() + (rememberMe ? REMEMBER_DAYS : SESSION_DAYS) * DAY_MS
      ),
    },
  });

  // raw token only goes in the cookie, DB keeps the hash
  return { token, record };
};

const revokeFamily = (familyId) =>
  prisma.refreshToken.updateMany({
    where: { family_id: familyId, revoked_at: null },
    data: { revoked_at: new Date() },
  });

// replaced a moment ago and the session is still alive
const isRecentRotation = async (record, now) => {
  if (!record.replaced_by_id || now - record.revoked_at > REUSE_GRACE_MS) {
    return false;
  }

  const active = await prisma.refreshToken.count({
    where: {
      family_id: record.family_id,
      revoked_at: null,
      expires_at: { gt: now },
    },
  });

  return active > 0;
};

// lost the race, give this request its own token for the same session
const continueSession = async (record, user) => ({
  status: "concurrent",
  userId: record.wholesaler_id,
  user,
  ...(await createRefreshToken(prisma, record.wholesaler_id, {
    familyId: record.family_id,
    rememberMe: record.remember_me,
  })),
});


// ===============================
// NEW SESSION (login / register)
// ===============================

export const issueRefreshToken = async (userId, rememberMe = false) => {
  const [, created] = await Promise.all([
    // clean up this user's expired tokens
    prisma.refreshToken.deleteMany({
      where: { wholesaler_id: userId, expires_at: { lt: new Date() } },
    }),
    createRefreshToken(prisma, userId, {
      familyId: crypto.randomUUID(),
      rememberMe,
    }),
  ]);

  return created;
};


// ===============================
// ROTATION (POST /refresh)
// ===============================

// status: rotated | concurrent (lost a race) | reused | invalid | expired
// reused = old token came back while the session is live, maybe stolen
export const rotateRefreshToken = async (token, userSelect = { id: true }) => {
  if (!token) return { status: "invalid" };

  const found = await prisma.refreshToken.findUnique({
    where: { token_hash: hashToken(token) },
    include: { wholesaler: { select: userSelect } },
  });

  if (!found) return { status: "invalid" };

  const { wholesaler: user, ...current } = found;

  const now = new Date();

  if (current.revoked_at) {
    if (await isRecentRotation(current, now)) return continueSession(current, user);

    // session still has a live token -> this old one is being reused
    const { count } = await revokeFamily(current.family_id);

    return count > 0
      ? { status: "reused", userId: current.wholesaler_id }
      : { status: "invalid" };
  }

  if (current.expires_at <= now) return { status: "expired" };

  // conditional update, only one of two parallel requests can win
  const next = await createRefreshToken(prisma, current.wholesaler_id, {
    familyId: current.family_id,
    rememberMe: current.remember_me,
  });

  const claimed = await prisma.refreshToken.updateMany({
    where: { id: current.id, revoked_at: null },
    data: { revoked_at: now, replaced_by_id: next.record.id },
  });

  if (claimed.count === 1) {
    return { status: "rotated", userId: current.wholesaler_id, user, ...next };
  }

  // lost the race, fine if the winner was a refresh and not a logout
  const [, latest] = await Promise.all([
    prisma.refreshToken.delete({ where: { id: next.record.id } }),
    prisma.refreshToken.findUnique({ where: { id: current.id } }),
  ]);

  return (await isRecentRotation(latest, new Date()))
    ? continueSession(latest, user)
    : { status: "invalid" };
};


// ===============================
// LOGOUT
// ===============================

// revokes the whole session (token family)
export const revokeRefreshToken = async (token) => {
  if (!token) return;

  const record = await prisma.refreshToken.findUnique({
    where: { token_hash: hashToken(token) },
    select: { family_id: true },
  });

  if (record) await revokeFamily(record.family_id);
};
