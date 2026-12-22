const API_URL = import.meta.env.VITE_API_URL;

// One shared token for the whole app, so a reload refreshes only once
let accessToken = null;
let refreshRequest = null;
let sessionVersion = 0;

const tokenListeners = new Set();

const updateAccessToken = (token) => {
    accessToken = token || null;
    tokenListeners.forEach((listener) => listener(accessToken));
};

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
    sessionVersion++;
    updateAccessToken(token);
};

// Runs listener on every token change, returns unsubscribe
export const onAccessTokenChange = (listener) => {
    tokenListeners.add(listener);
    return () => tokenListeners.delete(listener);
};

// Refresh access token
export function refreshSession() {
    if (!refreshRequest) {
        const currentVersion = sessionVersion;

        refreshRequest = fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            credentials: "include",
        })
            .then(async (response) => {
                const result = await response
                    .json()
                    .catch(() => ({}));

                if (!response.ok || !result.token) {
                    const error = new Error(
                        result.message || "Unable to refresh session"
                    );

                    error.status = response.status;

                    throw error;
                }

                // Drop a stale refresh after logout or a new login
                if (currentVersion !== sessionVersion) {
                    throw new Error("Session changed");
                }

                updateAccessToken(result.token);

                return result;
            })
            .catch((error) => {
                if (
                    currentVersion === sessionVersion &&
                    (error.status === 401 ||
                     error.status === 403)
                ) {
                    updateAccessToken(null);
                }

                throw error;
            })
            .finally(() => {
                refreshRequest = null;
            });
    }

    return refreshRequest;
}

// Authenticated API request
export async function apiFetch(path, options = {}) {
    const requestVersion = sessionVersion;
    const tokenUsed = accessToken;

    const send = () => {
        const headers = new Headers(options.headers);

        if (accessToken) {
            headers.set(
                "Authorization",
                `Bearer ${accessToken}`
            );
        } else {
            headers.delete("Authorization");
        }

        return fetch(`${API_URL}${path}`, {
            ...options,
            credentials: "include",
            headers,
        });
    };

    let response = await send();

    if (response.status !== 401) {
        return response;
    }

    try {
        if (requestVersion !== sessionVersion) {
            throw new Error("Session changed");
        }

        // Another request may have refreshed it already
        if (!accessToken || accessToken === tokenUsed) {
            await refreshSession();
        }

        if (requestVersion !== sessionVersion) {
            throw new Error("Session changed");
        }

        // Retry once with the new token
        response = await send();

        return response;
    } catch (error) {
        if (
            requestVersion === sessionVersion &&
            (error.status === 401 ||
             error.status === 403)
        ) {
            setAccessToken(null);
            window.location.replace("/login");
        }

        // Network, 429 and server errors don't log the user out
        throw error;
    }
    
}

// Logout
export async function logout() {
    setAccessToken(null);

    // Let a running refresh finish before revoking the session
    if (refreshRequest) {
        await refreshRequest.catch(() => {});
    }

    const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Server logout failed");
    }
}