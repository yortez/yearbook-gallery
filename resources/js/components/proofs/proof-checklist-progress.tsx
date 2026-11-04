import { cn } from '@/lib/utils';

/**
 * Review checklist progress drawn as one stitch per checklist item, so a row
 * shows how many checks are still open without reading the fraction.
 */
export function ProofChecklistProgress({
    checked,
    total,
    className,
}: {
    checked: number;
    total: number;
    className?: string;
}) {
    const stepCount = Math.max(total, 1);
    const checkedCount = Math.min(Math.max(checked, 0), stepCount);

    return (
        <div className={cn('flex items-center gap-2.5', className)}>
            <div
                role="progressbar"
                aria-label={`${checkedCount} of ${stepCount} review checks complete`}
                aria-valuemin={0}
                aria-valuemax={stepCount}
                aria-valuenow={checkedCount}
                className="flex h-2.5 w-[118px] shrink-0 gap-[2px]"
            >
                {Array.from({ length: stepCount }, (_, index) => (
                    <span
                        key={index}
                        aria-hidden="true"
                        className={cn(
                            'h-full flex-1 rounded-[1px]',
                            index < checkedCount ? 'bg-leaf' : 'bg-line',
                        )}
                    />
                ))}
            </div>
            <span className="text-[11.5px] text-ink-soft tabular-nums">
                {checkedCount}/{stepCount}
            </span>
        </div>
    );
}
