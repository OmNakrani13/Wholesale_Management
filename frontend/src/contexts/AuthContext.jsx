import {
    createContext,
    useContext,
    useState,
    useEffect,
} from "react";

const AuthContext = createContext(null);

const API_URL = import.meta.env.VITE_API_URL;

// Prevent duplicate refresh requests during initialization.
let refreshPromise = null;

const restoreSession = () => {

    if (!refreshPromise) {

        refreshPromise = fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            credentials: "include",
        })
            .then(async (response) => {

                if (!response.ok) return null;

                return response.json();

            })
            .finally(() => {
                refreshPromise = null;
            });

    }

    return refreshPromise;
};

export function AuthProvider({ children }) {

    const [accessToken, setAccessToken] = useState(null);

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);

    // Restore authentication after browser refresh.

    useEffect(() => {

        let active = true;

        const initializeAuth = async () => {

            try {

                const result = await restoreSession();

                if (active && result?.token) {

                    setAccessToken(result.token);

                    setUser(result.user || null);

                }

            } catch (error) {

                console.error("Session restoration failed:", error);

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        initializeAuth();

        return () => {
            active = false;
        };

    }, []);

    const login = (token, userData) => {

        setAccessToken(token);
        setUser(userData);

    };

    const logout = async () => {

        const response = await fetch(`${API_URL}/auth/logout`, {
            method: "POST",
            credentials: "include",
        });

        if (!response.ok) {
            throw new Error("Logout failed.");
        }

        setAccessToken(null);
        setUser(null);

    };

    return (
        <AuthContext.Provider
            value={{
                accessToken,
                setAccessToken,
                user,
                setUser,
                loading,
                login,
                logout,
                isAuthenticated: Boolean(accessToken),
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
}