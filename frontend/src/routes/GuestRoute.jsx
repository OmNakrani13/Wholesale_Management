import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";

import { getAccessToken, refreshSession } from "../services/api";

// Logged-in users (remember me) skip login and go to the dashboard
export default function GuestRoute() {

    const navigate = useNavigate();

    const [checking, setChecking] = useState(true);

    useEffect(() => {
        let active = true;

        const session = getAccessToken()
            ? Promise.resolve()
            : refreshSession();

        session
            .then(() => active && navigate("/dashboard", { replace: true }))
            .catch(() => active && setChecking(false));

        return () => {
            active = false;
        };
    }, [navigate]);

    if (checking) return null;

    return <Outlet />;
}
