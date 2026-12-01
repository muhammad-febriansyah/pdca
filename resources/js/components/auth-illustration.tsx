const BARS = [
    { name: 'Revenue', width: '84%' },
    { name: 'Gross Margin', width: '68%' },
    { name: 'Cost', width: '46%' },
];

/**
 * Decorative dashboard preview. It never shows company figures because the
 * pages using it can be opened without signing in.
 */
export default function AuthIllustration() {
    return (
        <div
            aria-hidden="true"
            className="relative grid grid-cols-[1.15fr_0.85fr] items-start gap-4 text-foreground"
        >
            <div className="flex flex-col gap-3 rounded-2xl bg-card p-4.5">
                <span className="text-[13px] font-semibold">Tren bulanan</span>
                <svg
                    viewBox="0 0 320 120"
                    preserveAspectRatio="none"
                    fill="none"
                    className="h-36 w-full"
                >
                    <path
                        d="M0 20H320M0 60H320M0 100H320"
                        className="stroke-border"
                    />
                    <path
                        d="M0 106C40 100 60 92 90 94S140 100 170 84S240 84 320 62"
                        className="stroke-chart-neutral"
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                    />
                    <path
                        d="M0 96C30 92 40 70 70 74S110 92 140 66S190 70 220 46S280 40 320 18"
                        className="stroke-primary"
                        strokeWidth="3"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
            </div>
            <div className="mt-12 flex flex-col gap-3 rounded-2xl bg-card p-4.5">
                <span className="text-[13px] font-semibold">Pencapaian</span>
                {BARS.map((bar) => (
                    <div key={bar.name} className="flex flex-col gap-1">
                        <span className="text-xs">{bar.name}</span>
                        <div className="h-2 overflow-hidden rounded-full bg-secondary">
                            <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: bar.width }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
