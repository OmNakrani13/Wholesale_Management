// The access token is kept in memory only, never in localStorage, so a script
// injected into the page can't read it from storage. The refresh token is an
// httpOnly cookie that the browser sends to /api/auth by itself.

const API_URL = import.meta.env.VITE_API_URL;

let accessToken = null;
let refreshRequest = null;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
    accessToken = token || null;
};

// Gets a new access token using the refresh-token cookie. Callers at the same
// time share one request, because each refresh token can be used only once.
export function refreshSession() {
    if (!refreshRequest) {
        refreshRequest = fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            credentials: "include",
        })
            .then(async (response) => {
                const result = await response.json().catch(() => ({}));

                if (!response.ok || !result.token) {
                    throw new Error(result.message || "Session expired");
                }

                accessToken = result.token;

                return result;
            })
            .catch((error) => {
                accessToken = null;
                throw error;
            })
            .finally(() => {
                refreshRequest = null;
            });
    }

    return refreshRequest;
}

// fetch() for API calls that need a login. Sends the access token; when the
// server answers 401 (token expired, or lost on a page reload) it refreshes
// once and retries. If the session is gone it goes to the login page.
export async function apiFetch(path, options = {}) {
    const send = () =>
        fetch(`${API_URL}${path}`, {
            ...options,
            credentials: "include",
            headers: {
                ...options.headers,
                ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
            },
        });

    let response = await send();

    if (response.status === 401) {
        try {
            await refreshSession();
        } catch {
            window.location.replace("/login");
            return response;
        }

        response = await send();
    }

    return response;
}

export async function logout() {
    try {
        await fetch(`${API_URL}/auth/logout`, {
            method: "POST",
            credentials: "include",
        });
    } catch {
        // Server unreachable: still log out in this tab.
    } finally {
        accessToken = null;
    }
}
