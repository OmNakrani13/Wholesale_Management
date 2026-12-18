const API_URL = import.meta.env.VITE_API_URL;

let accessToken = null;
let refreshRequest = null;
let sessionVersion = 0;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
    sessionVersion++;
    accessToken = token || null;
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

                // Prevent an old refresh from restoring
                // authentication after logout or another login.
                if (currentVersion !== sessionVersion) {
                    throw new Error("Session changed");
                }

                accessToken = result.token;

                return result;
            })
            .catch((error) => {
                if (
                    currentVersion === sessionVersion &&
                    (error.status === 401 ||
                     error.status === 403)
                ) {
                    accessToken = null;
                }

                throw error;
            })
            .finally(() => {
                refreshRequest = null;
            });
    }

    return refreshRequest;
}

// Centralized authenticated API request
export async function apiFetch(path, options = {}) {
    const requestVersion = sessionVersion;
    const tokenUsed = accessToken;
    console.log("API Path:", path);

    console.log("Signal:", options.signal);

    console.log(
        "Valid AbortSignal:",
        options.signal instanceof AbortSignal
    );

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

        // Another request may have already refreshed
        // the expired token.
        if (!accessToken || accessToken === tokenUsed) {
            await refreshSession();
        }

        if (requestVersion !== sessionVersion) {
            throw new Error("Session changed");
        }

        // Retry original request only once.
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

        // Network errors, 429 and server errors
        // should not automatically log the user out.
        throw error;
    }
    
}

// Logout
export async function logout() {
    setAccessToken(null);

    // Wait for an existing refresh to settle before
    // requesting revocation of the refresh session.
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