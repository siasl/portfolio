import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const read = (): Theme =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light';

/** Follows the OS color scheme on load and live changes; toggle switches temporarily for the current visit. */
export function useTheme() {
    const [theme, setTheme] = useState<Theme>(read);

    useEffect(() => {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const apply = (isDark: boolean) => {
            document.documentElement.classList.toggle('dark', isDark);
            setTheme(isDark ? 'dark' : 'light');
        };
        apply(mq.matches);
        const onChange = (e: MediaQueryListEvent) => apply(e.matches);
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    const toggle = useCallback(() => {
        const next: Theme = read() === 'dark' ? 'light' : 'dark';
        document.documentElement.classList.toggle('dark', next === 'dark');
        setTheme(next);
    }, []);

    return { theme, toggle };
}
