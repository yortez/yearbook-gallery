import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    BookOpen,
    Check,
    MessageSquare,
    Search,
    Send,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import PdfFirstPagePreview from '@/components/pdf-first-page-preview';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

type LayoutStatus = 'in_review' | 'approved' | 'needs_revision';

type PublicLayout = {
    id: number;
    title: string;
    schoolYear: number;
    status: LayoutStatus;
    fileUrl: string;
    notes: {
        id: number;
        note: string;
        createdAt: string | null;
        isAddressed: boolean;
    }[];
};

type NoteData = {
    client_name: string;
    note: string;
};

type StatusData = {
    status: LayoutStatus;
};

type ReviewDraft = {
    client_name: string;
    note: string;
    status?: LayoutStatus;
};

const statusMeta: Record<
    LayoutStatus,
    { label: string; chip: string; dot: string }
> = {
    in_review: {
        label: 'In review',
        chip: 'bg-amber-tint text-amber-ink',
        dot: 'bg-amber',
    },
    approved: {
        label: 'Approved',
        chip: 'bg-leaf-tint text-leaf',
        dot: 'bg-leaf-dot',
    },
    needs_revision: {
        label: 'Needs revision',
        chip: 'bg-rust-tint text-rust',
        dot: 'bg-rust',
    },
};

const statusOptions: { value: LayoutStatus; label: string }[] = [
    { value: 'in_review', label: 'In review' },
    { value: 'approved', label: 'Approved' },
    { value: 'needs_revision', label: 'Needs revision' },
];

function isLayoutStatus(value: unknown): value is LayoutStatus {
    return (
        value === 'in_review' ||
        value === 'approved' ||
        value === 'needs_revision'
    );
}

function ReviewStatusChip({
    status,
    className,
}: {
    status: LayoutStatus;
    className?: string;
}) {
    const meta = statusMeta[status];

    return (
        <span
            className={cn(
                'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-sm px-2 text-[11px] font-semibold',
                meta.chip,
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn('size-1.5 rounded-full', meta.dot)}
            />
            {meta.label}
        </span>
    );
}

function loadReviewDraft(key: string): ReviewDraft | null {
    try {
        const storedDraft = window.localStorage.getItem(key);

        if (!storedDraft) {
            return null;
        }

        const parsed: unknown = JSON.parse(storedDraft);

        if (typeof parsed !== 'object' || parsed === null) {
            return null;
        }

        const draft = parsed as Partial<ReviewDraft>;
        const result: ReviewDraft = {
            client_name:
                typeof draft.client_name === 'string' ? draft.client_name : '',
            note: typeof draft.note === 'string' ? draft.note : '',
            status: isLayoutStatus(draft.status) ? draft.status : undefined,
        };

        return result.note.trim() || result.status ? result : null;
    } catch {
        return null;
    }
}

function saveReviewDraft(key: string, draft: ReviewDraft): boolean {
    try {
        if (!draft.note.trim() && !draft.status) {
            window.localStorage.removeItem(key);
        } else {
            window.localStorage.setItem(key, JSON.stringify(draft));
        }

        return true;
    } catch {
        return false;
    }
}

function PublicEditionCard({ layout }: { layout: PublicLayout }) {
    const form = useForm<NoteData>({ client_name: '', note: '' });
    const review = useForm<StatusData>({ status: layout.status });
    const [open, setOpen] = useState(false);
    const [pane, setPane] = useState<'pdf' | 'review'>('pdf');
    const [submitted, setSubmitted] = useState(false);
    const [statusSaved, setStatusSaved] = useState(false);
    const [draftReady, setDraftReady] = useState(false);
    const [draftSaved, setDraftSaved] = useState(false);
    const [draftSaveFailed, setDraftSaveFailed] = useState(false);
    const draftKey = `yearbook-review-draft:${layout.id}`;

    useEffect(() => {
        const draft = loadReviewDraft(draftKey);

        if (draft) {
            form.setData('client_name', draft.client_name);
            form.setData('note', draft.note);

            if (draft.status) {
                review.setData('status', draft.status);
            }
        }

        setDraftReady(true);
    }, [draftKey, form.setData, review.setData]);

    useEffect(() => {
        if (!draftReady) {
            return;
        }

        const pendingStatus =
            review.data.status === layout.status
                ? undefined
                : review.data.status;
        const hasDraft = Boolean(form.data.note.trim() || pendingStatus);
        const saved = saveReviewDraft(draftKey, {
            client_name: form.data.client_name,
            note: form.data.note,
            status: pendingStatus,
        });

        setDraftSaved(hasDraft && saved);
        setDraftSaveFailed(hasDraft && !saved);
    }, [
        draftKey,
        draftReady,
        form.data.client_name,
        form.data.note,
        layout.status,
        review.data.status,
    ]);

    function handleOpenChange(nextOpen: boolean) {
        setOpen(nextOpen);

        if (nextOpen) {
            setPane('pdf');
            setSubmitted(false);
            setStatusSaved(false);
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubmitted(false);
        form.post(`/yearbooks/${layout.id}/notes`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setSubmitted(true);
            },
        });
    }

    function updateStatus(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setStatusSaved(false);
        review.patch(`/yearbooks/${layout.id}/status`, {
            preserveScroll: true,
            onSuccess: () => setStatusSaved(true),
        });
    }

    return (
        <article className="group min-w-0">
            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogTrigger asChild>
                    <button
                        type="button"
                        aria-label={`Review ${layout.title} yearbook`}
                        className="relative block aspect-[4/3] w-full overflow-hidden border border-line bg-veil shadow-[0_18px_40px_-30px_rgba(32,59,44,0.65)] outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
                    >
                        <PdfFirstPagePreview
                            title={layout.title}
                            url={layout.fileUrl}
                        />
                        <span
                            aria-hidden="true"
                            className="absolute inset-0 bg-ink/0 transition-colors group-hover:bg-ink/[0.06]"
                        />
                    </button>
                </DialogTrigger>

                <div className="mt-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold text-ink">
                            {layout.title}
                        </h2>
                        <div className="mt-1.5 flex items-center gap-3 text-xs text-ink-muted">
                            <span className="tabular-nums">
                                {layout.schoolYear}
                            </span>
                            {layout.notes.length > 0 && (
                                <span className="inline-flex items-center gap-1">
                                    <MessageSquare
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    <span className="tabular-nums">
                                        {layout.notes.length}
                                    </span>
                                    <span className="sr-only">
                                        submitted notes
                                    </span>
                                </span>
                            )}
                        </div>
                    </div>
                    <ReviewStatusChip status={layout.status} />
                </div>

                <DialogTrigger asChild>
                    <button
                        type="button"
                        className="mt-3 inline-flex items-center gap-1.5 py-1 text-[13px] font-medium text-ink underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
                    >
                        Review yearbook
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                    </button>
                </DialogTrigger>

                <DialogContent className="h-[calc(100dvh-0.5rem)] w-[calc(100%-0.5rem)] max-w-[86rem] grid-rows-[auto_auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-lg border-line bg-paper p-0 text-ink sm:max-w-[86rem] md:h-[calc(100dvh-2rem)] md:max-h-[52rem] md:w-[calc(100%-2rem)] md:grid-rows-[auto_minmax(0,1fr)]">
                    <DialogHeader className="flex flex-row flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-3 pr-14 text-left md:px-6">
                        <DialogTitle className="truncate text-[17px] font-semibold tracking-[-0.015em] text-ink">
                            {layout.title}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-ink-muted tabular-nums">
                            School year {layout.schoolYear}
                        </DialogDescription>
                        <ReviewStatusChip
                            status={layout.status}
                            className="ml-1"
                        />
                    </DialogHeader>

                    <div
                        className="flex h-11 items-center gap-1 border-b border-line px-3 md:hidden"
                        aria-label="Review views"
                        role="group"
                    >
                        <button
                            type="button"
                            aria-pressed={pane === 'pdf'}
                            onClick={() => setPane('pdf')}
                            className={cn(
                                'h-8 rounded-sm px-3 text-xs font-medium transition-colors',
                                pane === 'pdf'
                                    ? 'bg-veil text-ink'
                                    : 'text-ink-soft hover:text-ink',
                            )}
                        >
                            PDF
                        </button>
                        <button
                            type="button"
                            aria-pressed={pane === 'review'}
                            onClick={() => setPane('review')}
                            className={cn(
                                'h-8 rounded-sm px-3 text-xs font-medium transition-colors',
                                pane === 'review'
                                    ? 'bg-veil text-ink'
                                    : 'text-ink-soft hover:text-ink',
                            )}
                        >
                            Review
                        </button>
                    </div>

                    <div className="grid min-h-0 md:grid-cols-[minmax(0,1fr)_24rem]">
                        <div
                            className={cn(
                                'min-h-0 bg-[#303431]',
                                pane === 'review' && 'hidden md:block',
                            )}
                        >
                            <iframe
                                src={layout.fileUrl}
                                title={`${layout.title} yearbook`}
                                className="size-full border-0 bg-white"
                            />
                        </div>

                        <aside
                            className={cn(
                                'min-h-0 overflow-y-auto border-line bg-sheet md:flex md:flex-col md:overflow-hidden md:border-l',
                                pane === 'pdf' && 'hidden md:flex',
                            )}
                        >
                            <section className="border-b border-line-soft px-4 py-4">
                                <h3 className="text-[13px] font-semibold text-ink">
                                    Review status
                                </h3>
                                <form
                                    onSubmit={updateStatus}
                                    className="mt-2.5 flex items-center gap-2"
                                >
                                    <Select
                                        value={review.data.status}
                                        onValueChange={(value) =>
                                            review.setData(
                                                'status',
                                                value as LayoutStatus,
                                            )
                                        }
                                    >
                                        <SelectTrigger
                                            aria-label="Set review status"
                                            className="h-9 flex-1 rounded-md border-line bg-white px-2.5 text-[13px] text-ink-body shadow-none focus-visible:border-ink focus-visible:ring-ink/15"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statusOptions.map((option) => (
                                                <SelectItem
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button
                                        type="submit"
                                        disabled={review.processing}
                                        className="h-9 shrink-0 rounded-md bg-ink px-3 text-xs font-medium text-paper hover:bg-ink-body"
                                    >
                                        {review.processing
                                            ? 'Saving…'
                                            : 'Save status'}
                                    </Button>
                                </form>
                                {review.errors.status && (
                                    <p className="mt-2 text-xs text-destructive">
                                        {review.errors.status}
                                    </p>
                                )}
                                {statusSaved && (
                                    <p
                                        role="status"
                                        className="mt-2 text-xs text-leaf"
                                    >
                                        Status updated.
                                    </p>
                                )}
                            </section>

                            <section className="border-b border-line-soft px-4 py-4">
                                <h3 className="text-[13px] font-semibold text-ink">
                                    Add a note
                                </h3>
                                <form
                                    onSubmit={submit}
                                    className="mt-3 grid gap-3"
                                >
                                    <div className="grid gap-1.5">
                                        <Label
                                            htmlFor={`client-name-${layout.id}`}
                                            className="text-xs font-medium text-ink-soft"
                                        >
                                            Your name{' '}
                                            <span className="font-normal text-ink-muted">
                                                (optional)
                                            </span>
                                        </Label>
                                        <Input
                                            id={`client-name-${layout.id}`}
                                            value={form.data.client_name}
                                            onChange={(event) =>
                                                form.setData(
                                                    'client_name',
                                                    event.target.value,
                                                )
                                            }
                                            maxLength={120}
                                            className="h-9 rounded-md border-line bg-white px-2.5 text-[13px] text-ink shadow-none placeholder:text-ink-faint focus-visible:border-ink focus-visible:ring-ink/15"
                                        />
                                        {form.errors.client_name && (
                                            <span className="text-xs text-destructive">
                                                {form.errors.client_name}
                                            </span>
                                        )}
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label
                                            htmlFor={`note-${layout.id}`}
                                            className="text-xs font-medium text-ink-soft"
                                        >
                                            Note
                                        </Label>
                                        <textarea
                                            id={`note-${layout.id}`}
                                            value={form.data.note}
                                            onChange={(event) =>
                                                form.setData(
                                                    'note',
                                                    event.target.value,
                                                )
                                            }
                                            maxLength={3000}
                                            rows={4}
                                            required
                                            className="min-h-[104px] w-full resize-y rounded-md border border-line bg-white px-2.5 py-2 text-[13px] leading-5 text-ink-body shadow-none outline-none placeholder:text-ink-faint focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/15"
                                        />
                                        {form.errors.note && (
                                            <span className="text-xs text-destructive">
                                                {form.errors.note}
                                            </span>
                                        )}
                                    </div>

                                    {draftSaved && (
                                        <p
                                            role="status"
                                            className="flex items-center gap-1.5 text-[11px] text-leaf"
                                        >
                                            <Check
                                                className="size-3"
                                                aria-hidden="true"
                                            />
                                            Draft saved on this device
                                        </p>
                                    )}
                                    {draftSaveFailed && (
                                        <p
                                            role="alert"
                                            className="text-[11px] text-destructive"
                                        >
                                            This browser could not save your
                                            draft. Keep this page open until you
                                            send it.
                                        </p>
                                    )}
                                    {submitted && (
                                        <p
                                            role="status"
                                            className="text-xs text-leaf"
                                        >
                                            Your note was sent.
                                        </p>
                                    )}

                                    <Button
                                        type="submit"
                                        disabled={form.processing}
                                        className="h-9 w-full gap-2 rounded-md bg-ink text-xs font-medium text-paper hover:bg-ink-body"
                                    >
                                        <Send
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                        {form.processing
                                            ? 'Sending…'
                                            : 'Send note'}
                                    </Button>
                                </form>
                            </section>

                            <section className="px-4 py-4 md:flex md:min-h-0 md:flex-1 md:flex-col">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-[13px] font-semibold text-ink">
                                        Submitted notes
                                    </h3>
                                    <span className="text-xs text-ink-muted tabular-nums">
                                        {layout.notes.length}
                                    </span>
                                </div>
                                {layout.notes.length > 0 ? (
                                    <ul className="mt-3 grid gap-3 md:min-h-0 md:overflow-y-auto md:pr-1">
                                        {layout.notes.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex items-start gap-2.5"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className={cn(
                                                        'mt-0.5 grid size-4 shrink-0 place-items-center',
                                                        item.isAddressed
                                                            ? 'bg-leaf-tint text-leaf'
                                                            : 'border border-line bg-white',
                                                    )}
                                                >
                                                    {item.isAddressed && (
                                                        <Check className="size-3" />
                                                    )}
                                                </span>
                                                <span className="min-w-0">
                                                    <span
                                                        className={cn(
                                                            'block text-[12.5px] leading-5',
                                                            item.isAddressed
                                                                ? 'text-ink-soft'
                                                                : 'text-ink-body',
                                                        )}
                                                    >
                                                        <span className="sr-only">
                                                            {item.isAddressed
                                                                ? 'Addressed: '
                                                                : 'Unaddressed: '}
                                                        </span>
                                                        {item.note}
                                                    </span>
                                                    {item.createdAt && (
                                                        <time className="mt-0.5 block text-[11px] text-ink-muted tabular-nums">
                                                            {item.createdAt}
                                                        </time>
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-3 text-xs text-ink-muted">
                                        No notes submitted yet.
                                    </p>
                                )}
                            </section>
                        </aside>
                    </div>
                </DialogContent>
            </Dialog>
        </article>
    );
}

export default function PublicYearbook({
    layouts,
}: {
    layouts: PublicLayout[];
}) {
    const [search, setSearch] = useState('');
    const [selectedYear, setSelectedYear] = useState('all');
    const years = [...new Set(layouts.map((layout) => layout.schoolYear))].sort(
        (first, second) => second - first,
    );
    const visibleLayouts = layouts.filter((layout) => {
        const matchesSearch = `${layout.title} ${layout.schoolYear}`
            .toLowerCase()
            .includes(search.trim().toLowerCase());

        return (
            matchesSearch &&
            (selectedYear === 'all' || `${layout.schoolYear}` === selectedYear)
        );
    });
    const isFiltered = search.trim() !== '' || selectedYear !== 'all';
    const editionLabel = visibleLayouts.length === 1 ? 'edition' : 'editions';

    function clearFilters() {
        setSearch('');
        setSelectedYear('all');
    }

    return (
        <>
            <Head title="Yearbook library" />
            <main className="min-h-screen bg-paper px-4 pb-8 text-ink sm:px-8">
                <div className="mx-auto w-full max-w-[1240px]">
                    <header className="flex h-16 items-center justify-between border-b border-line">
                        <Link
                            href="/yearbooks"
                            className="text-[15px] font-semibold tracking-[0.2em] text-ink"
                        >
                            PRIMUS
                        </Link>
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-1.5 text-[13px] text-ink-soft transition-colors hover:text-ink focus-visible:underline focus-visible:outline-none"
                        >
                            Sign in
                            <ArrowUpRight
                                className="size-3.5"
                                aria-hidden="true"
                            />
                        </Link>
                    </header>

                    <section className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-8 pb-8">
                        <div className="flex items-baseline gap-3">
                            <h1 className="text-[26px] leading-none font-semibold tracking-[-0.025em] text-ink sm:text-[28px]">
                                Yearbook library
                            </h1>
                            <span className="text-[13px] text-ink-muted tabular-nums">
                                {isFiltered
                                    ? `${visibleLayouts.length} of ${layouts.length} ${editionLabel}`
                                    : `${visibleLayouts.length} ${editionLabel}`}
                            </span>
                        </div>

                        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                            <div className="relative w-full sm:w-[264px]">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
                                    aria-hidden="true"
                                />
                                <Input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Search yearbooks"
                                    aria-label="Search yearbooks"
                                    className="h-10 w-full rounded-md border-line bg-white pr-3 pl-9 text-[13px] text-ink shadow-none placeholder:text-ink-faint focus-visible:border-ink focus-visible:ring-ink/15"
                                />
                            </div>
                            <Select
                                value={selectedYear}
                                onValueChange={setSelectedYear}
                            >
                                <SelectTrigger
                                    aria-label="Filter by school year"
                                    className="h-10 w-full rounded-md border-line bg-white px-3 text-[13px] text-ink-body shadow-none focus-visible:border-ink focus-visible:ring-ink/15 sm:w-[146px]"
                                >
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All years
                                    </SelectItem>
                                    {years.map((year) => (
                                        <SelectItem
                                            key={year}
                                            value={`${year}`}
                                        >
                                            {year}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </section>

                    {visibleLayouts.length > 0 ? (
                        <section
                            aria-label="Published yearbooks"
                            className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
                        >
                            {visibleLayouts.map((layout) => (
                                <PublicEditionCard
                                    key={layout.id}
                                    layout={layout}
                                />
                            ))}
                        </section>
                    ) : (
                        <div className="grid place-items-center border border-line bg-sheet px-6 py-16 text-center">
                            <span className="grid size-11 place-items-center rounded-md border border-line bg-paper text-ink-soft">
                                <BookOpen
                                    className="size-5"
                                    aria-hidden="true"
                                />
                            </span>
                            <h2 className="mt-4 text-[15px] font-semibold text-ink">
                                {layouts.length === 0
                                    ? 'No published yearbooks'
                                    : 'No editions found'}
                            </h2>
                            <p className="mt-1.5 max-w-sm text-[13px] leading-6 text-ink-muted">
                                {layouts.length === 0
                                    ? 'Published yearbooks appear here once they are shared.'
                                    : 'Try a different title or school year.'}
                            </p>
                            {layouts.length > 0 && isFiltered && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={clearFilters}
                                    className="mt-5 h-9 rounded-md border-line bg-white px-4 text-[13px] text-ink-body hover:border-ink/40 hover:bg-white"
                                >
                                    Clear filters
                                </Button>
                            )}
                        </div>
                    )}

                    <footer className="mt-16 flex items-center justify-between border-t border-line pt-5 text-xs text-ink-muted">
                        <span className="tracking-[0.18em] text-ink-soft">
                            PRIMUS
                        </span>
                        <span>Yearbook archive</span>
                    </footer>
                </div>
            </main>
        </>
    );
}
