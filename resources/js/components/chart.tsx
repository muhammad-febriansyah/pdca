import type { ApexOptions } from 'apexcharts';
import type ApexCharts from 'apexcharts';
import { useEffect, useRef } from 'react';
import { cssColor } from '@/lib/chart-colors';
import { cn } from '@/lib/utils';

type ChartProps = {
    /** Built in the browser, because colors are read from the stylesheet. */
    options: () => ApexOptions;
    /** Changes whenever the options would differ. */
    dependency: string;
    label: string;
    height: number;
    className?: string;
};

/** ApexCharts redraws 150 ms after a resize and does not cancel that on destroy. */
function stopRedraw(chart: ApexCharts) {
    const { w } = chart as unknown as {
        w: { globals: { resizeTimer?: number | null } };
    };

    window.clearTimeout(w.globals.resizeTimer ?? undefined);
}

/**
 * ApexCharts needs the DOM, so it is loaded after mount. Height is reserved
 * up front to keep the layout from jumping.
 */
export function Chart({
    options,
    dependency,
    label,
    height,
    className,
}: ChartProps) {
    const container = useRef<HTMLDivElement>(null);
    const build = useRef(options);

    useEffect(() => {
        build.current = options;
    });

    useEffect(() => {
        let chart: ApexCharts | null = null;
        let isCancelled = false;

        // Every chart draws in its own element, so one that is being replaced
        // can never draw over its successor.
        const host = document.createElement('div');
        container.current?.append(host);

        void import('apexcharts').then(({ default: Apex }) => {
            if (isCancelled) {
                return;
            }

            const chosen = build.current();

            chart = new Apex(host, {
                ...chosen,
                chart: {
                    fontFamily: 'inherit',
                    foreColor: cssColor('muted-foreground'),
                    toolbar: { show: false },
                    zoom: { enabled: false },
                    animations: {
                        enabled: !matchMedia('(prefers-reduced-motion: reduce)')
                            .matches,
                        speed: 500,
                    },
                    ...chosen.chart,
                },
            });

            void chart.render();
        });

        return () => {
            isCancelled = true;

            if (chart) {
                stopRedraw(chart);
                chart.destroy();
            }

            host.remove();
        };
    }, [dependency]);

    return (
        <div
            role="img"
            aria-label={label}
            className={cn('min-w-0', className)}
            style={{ minHeight: height }}
        >
            <div ref={container} />
        </div>
    );
}
