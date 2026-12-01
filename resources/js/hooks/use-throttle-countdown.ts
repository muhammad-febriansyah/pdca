import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/**
 * Turn a "too many requests" response into a countdown instead of an error page.
 */
export function useThrottleCountdown(): number {
    const [seconds, setSeconds] = useState(0);

    useEffect(() => {
        return router.on('httpException', (event) => {
            const { status, headers } = event.detail.response;

            if (status !== 429) {
                return;
            }

            event.preventDefault();

            const retryAfter = Object.entries(headers).find(
                ([name]) => name.toLowerCase() === 'retry-after',
            )?.[1];

            setSeconds(Number(retryAfter) || 60);
        });
    }, []);

    useEffect(() => {
        if (seconds <= 0) {
            return;
        }

        const timer = setTimeout(() => setSeconds(seconds - 1), 1000);

        return () => clearTimeout(timer);
    }, [seconds]);

    return seconds;
}
