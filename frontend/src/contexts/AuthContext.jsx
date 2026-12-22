import {
    createContext,
    useContext,
    useState,
    useEffect,
} from "react";

import {
    getAccessToken,
    setAccessToken as storeAccessToken,
    onAccessTokenChange,
    refreshSession,
    logout as endSession,
} from "../services/api";

const AuthContext = createContext(null);

// Token lives in services/api.js, this context just mirrors it

export function AuthProvider({ children }) {

    const [accessToken, setAccessToken] = useState(getAccessToken);

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);

    // Track token changes from login, refresh, logout and expiry

    useEffect(() => {

        return onAccessTokenChange((token) => {

            setAccessToken(token);

            if (!token) setUser(null);

        });

    }, []);

    // Restore the session after a page reload

    useEffect(() => {

        let active = true;

        const initializeAuth = async () => {

            try {

                // Reuses the layout's refresh call if one is running
                const result = getAccessToken()
                    ? null
                    : await refreshSession();

                if (active && result?.user) {

                    setUser(result.user);

                }

            } catch (error) {

                // 401 just means no refresh cookie, not an error
                if (!error.status) {
                    console.error("Session restoration failed:", error);
                }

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

        storeAccessToken(token);
        setUser(userData);

    };

    const logout = async () => {

        await endSession();

        setUser(null);

    };

    return (
        <AuthContext.Provider
            value={{
                accessToken,
                setAccessToken: storeAccessToken,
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