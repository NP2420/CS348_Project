import { useEffect, useRef, useState } from "react";

const DEFAULT_COOLDOWN_SECONDS = 30;

// Disables a resend button for a short window after each click (client side)
export function useResendCooldown(seconds: number = DEFAULT_COOLDOWN_SECONDS) {
    const [remaining, setRemaining] = useState(0);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, []);

    function start() {
        setRemaining(seconds);

        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }

        intervalRef.current = setInterval(() => {
            setRemaining((current) => {
                if (current <= 1) {
                    if (intervalRef.current) {
                        clearInterval(intervalRef.current);
                    }

                    return 0;
                }

                return current - 1;
            });
        }, 1000);
    }

    return { remaining, isActive: remaining > 0, start };
}
