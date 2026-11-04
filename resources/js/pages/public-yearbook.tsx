import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowUpRight, BookOpen, Check, Search, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import PdfFirstPagePreview from '@/components/pdf-first-page-preview';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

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

type LayoutStatus = 'in_review' | 'approved' | 'needs_revision';

const statusLabels: Record<LayoutStatus, string> = {
    in_review: 'In review',
    approved: 'Approved',
    needs_revision: 'Needs revision',
};

const statusStyles: Record<LayoutStatus, string> = {
    in_review: 'bg-[#f4ebd8] text-[#8b6528]',
    approved: 'bg-[#e2ece4] text-[#31543e]',
    needs_revision: 'bg-[#f3e5df] text-[#9e4f37]',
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

function isLayoutStatus(value: unknown): value is LayoutStatus {
    return (
        value === 'in_review' ||
        value === 'approved' ||
        value === 'needs_revision'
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
                typeof draft.client_name === 'string'
                    ? draft.client_name
                    : '',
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

function PublicLayoutCard({ layout }: { layout: PublicLayout }) {
    const form = useForm<NoteData>({ client_name: '', note: '' });
    const review = useForm<StatusData>({ status: layout.status });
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
            <Dialog>
                <DialogTrigger asChild>
                    <button
                        type="button"
                        aria-label={`Review ${layout.title} yearbook`}
                        className="relative block aspect-[1.34/1] w-full overflow-hidden border border-[#d5d8cf] bg-[#e6e5dc] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52715d]"
                    >
                        <PdfFirstPagePreview
                            title={layout.title}
                            url={layout.fileUrl}
                        />
                        <span className="absolute inset-0 bg-[#203b2c]/0 transition-colors group-hover:bg-[#203b2c]/10" />
                        <span className="absolute right-3 bottom-3 flex size-9 items-center justify-center bg-[#f3f1e9] text-[#203b2c] opacity-0 transition-opacity group-hover:opacity-100">
                            <ArrowUpRight
                                className="size-4"
                                aria-hidden="true"
                            />
                        </span>
                    </button>
                </DialogTrigger>
                <div className="flex items-start justify-between gap-3 pt-3">
                    <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-[#283c2e]">
                            {layout.title}
                        </h3>
                        <p className="mt-1 truncate text-xs text-[#788179]">
                            {layout.schoolYear}
                        </p>
                    </div>
                    <span className="shrink-0 pt-0.5 text-xs font-medium text-[#52715d]">
                        Review yearbook
                    </span>
                </div>
                <DialogContent className="h-[94dvh] max-h-[56rem] w-[calc(100%-1rem)] max-w-[88rem] grid-rows-[auto_minmax(12rem,0.8fr)_minmax(0,1fr)] gap-0 overflow-hidden rounded-md border-[#d6d7cd] bg-[#f3f1e9] p-0 sm:max-w-[88rem] md:min-h-[28rem] md:min-w-[40rem] md:resize md:grid-cols-[minmax(0,1.8fr)_minmax(20rem,0.8fr)] md:grid-rows-[auto_minmax(0,1fr)]">
                    <DialogHeader className="border-b border-[#d6d7cd] px-5 py-4 pr-14 text-left md:col-span-2">
                        <DialogTitle className="text-lg text-[#203b2c]">
                            {layout.title}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-[#788179]">
                            {layout.schoolYear} · Unsent changes are saved as a
                            draft on this device.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="min-h-0 bg-[#303431]">
                        <iframe
                            src={layout.fileUrl}
                            title={`${layout.title} yearbook`}
                            className="size-full border-0 bg-white"
                        />
                    </div>
                    <aside className="min-h-0 overflow-y-auto border-t border-[#d6d7cd] px-5 py-4 md:border-t-0 md:border-l">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-semibold text-[#58645b]">
                                Review status
                            </h3>
                            <span
                                className={`px-2 py-1 text-[11px] font-medium ${statusStyles[layout.status]}`}
                            >
                                {statusLabels[layout.status]}
                            </span>
                        </div>
                        <form
                            onSubmit={updateStatus}
                            className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2"
                        >
                            <label
                                className="sr-only"
                                htmlFor={`status-${layout.id}`}
                            >
                                Set review status
                            </label>
                            <select
                                id={`status-${layout.id}`}
                                value={review.data.status}
                                onChange={(event) =>
                                    review.setData(
                                        'status',
                                        event.target.value as LayoutStatus,
                                    )
                                }
                                className="h-9 min-w-0 border border-[#d4d7ce] bg-white px-2 text-xs text-[#202923] outline-none focus:border-[#52715d] focus:ring-2 focus:ring-[#52715d]/15"
                            >
                                <option value="in_review">In review</option>
                                <option value="approved">Approved</option>
                                <option value="needs_revision">
                                    Needs revision
                                </option>
                            </select>
                            <button
                                type="submit"
                                disabled={review.processing}
                                className="h-9 bg-[#203b2c] px-3 text-xs font-medium text-white transition-colors hover:bg-[#31543e] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {review.processing ? 'Saving…' : 'Save status'}
                            </button>
                        </form>
                        {review.errors.status && (
                            <p className="mt-2 text-xs text-[#b13e31]">
                                {review.errors.status}
                            </p>
                        )}
                        {statusSaved && (
                            <p
                                role="status"
                                className="mt-2 text-xs text-[#31543e]"
                            >
                                Status updated.
                            </p>
                        )}
                        {draftSaved && (
                            <p role="status" className="mt-2 text-xs text-[#31543e]">
                                Draft saved on this device. Reopen this layout to
                                continue.
                            </p>
                        )}
                        {draftSaveFailed && (
                            <p role="alert" className="mt-2 text-xs text-[#b13e31]">
                                This browser could not save your draft. Keep this
                                page open until you send it.
                            </p>
                        )}

                        <section className="mt-5 border-t border-[#d6d7cd] pt-4">
                            <h3 className="text-sm font-semibold text-[#283c2e]">
                                Leave a note
                            </h3>
                            <form
                                onSubmit={submit}
                                className="mt-3 grid gap-3"
                            >
                                <label className="grid gap-1.5 text-xs font-medium text-[#58645b]">
                                    Your name{' '}
                                    <span className="font-normal">
                                        (optional)
                                    </span>
                                    <input
                                        value={form.data.client_name}
                                        onChange={(event) =>
                                            form.setData(
                                                'client_name',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={120}
                                        className="h-9 min-w-0 border border-[#d4d7ce] bg-white px-3 text-sm text-[#202923] outline-none focus:border-[#52715d] focus:ring-2 focus:ring-[#52715d]/15"
                                    />
                                    {form.errors.client_name && (
                                        <span className="text-[#b13e31]">
                                            {form.errors.client_name}
                                        </span>
                                    )}
                                </label>
                                <label className="grid gap-1.5 text-xs font-medium text-[#58645b]">
                                    Note
                                    <textarea
                                        value={form.data.note}
                                        onChange={(event) =>
                                            form.setData(
                                                'note',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={3000}
                                        rows={5}
                                        required
                                        className="min-w-0 resize-y border border-[#d4d7ce] bg-white px-3 py-2 text-sm text-[#202923] outline-none focus:border-[#52715d] focus:ring-2 focus:ring-[#52715d]/15"
                                    />
                                    {form.errors.note && (
                                        <span className="text-[#b13e31]">
                                            {form.errors.note}
                                        </span>
                                    )}
                                </label>
                                {submitted && (
                                    <p
                                        role="status"
                                        className="text-xs text-[#31543e]"
                                    >
                                        Your note was sent.
                                    </p>
                                )}
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="flex h-9 items-center justify-center gap-2 bg-[#203b2c] px-3 text-xs font-medium text-white transition-colors hover:bg-[#31543e] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <Send
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    {form.processing
                                        ? 'Sending…'
                                        : 'Send note'}
                                </button>
                            </form>
                            <div className="mt-4 border-t border-[#d6d7cd] pt-3">
                                <h4 className="text-xs font-semibold text-[#283c2e]">
                                    Submitted notes
                                </h4>
                                {layout.notes.length > 0 ? (
                                    <ul className="mt-2 grid gap-2">
                                        {layout.notes.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex items-start gap-2"
                                            >
                                                <span
                                                    role="img"
                                                    aria-label={
                                                        item.isAddressed
                                                            ? 'Completed'
                                                            : 'Not completed'
                                                    }
                                                    className="mt-0.5 grid size-4 shrink-0 place-items-center border border-[#526056] text-[#31543e]"
                                                >
                                                    {item.isAddressed && (
                                                        <Check
                                                            className="size-3"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span
                                                        className={`block text-xs leading-4 text-[#58645b] ${item.isAddressed ? 'line-through' : ''}`}
                                                    >
                                                        {item.note}
                                                    </span>
                                                    {item.createdAt && (
                                                        <time className="mt-0.5 block text-[11px] italic text-[#788179]">
                                                            {item.createdAt}
                                                        </time>
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-2 text-xs text-[#788179]">
                                        No notes submitted yet.
                                    </p>
                                )}
                            </div>
                        </section>
                    </aside>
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
        const matchesSearch =
            `${layout.title} ${layout.schoolYear}`
                .toLowerCase()
                .includes(search.trim().toLowerCase());

        return (
            matchesSearch &&
            (selectedYear === 'all' || `${layout.schoolYear}` === selectedYear)
        );
    });

    return (
        <>
            <Head title="Yearbook library" />
            <main className="min-h-screen bg-[#f3f1e9] px-4 py-6 text-[#202923] sm:px-7 lg:px-10 lg:py-9">
                <div className="mx-auto max-w-370">
                    <header className="flex items-center justify-between border-b border-[#d6d7cd] pb-5">
                        <Link
                            href="/yearbooks"
                            className="text-sm font-bold tracking-[0.2em] text-[#203b2c]"
                        >
                            PRIMUS
                        </Link>
                        <span className="text-xs font-medium tracking-[0.14em] text-[#788179] uppercase">
                            The yearbook library
                        </span>
                    </header>

                    <section className="grid gap-8 border-b border-[#d6d7cd] py-9 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-14">
                        <div>
                            <p className="mb-3 text-[10px] font-semibold tracking-[0.2em] text-[#bd704c] uppercase">
                                Stories worth keeping
                            </p>
                            <h1 className="max-w-3xl font-serif text-4xl leading-[1.05] text-[#203b2c] sm:text-5xl lg:text-6xl">
                                The years,{' '}
                                <span className="italic">in print.</span>
                            </h1>
                            <p className="mt-4 max-w-xl text-sm leading-6 text-[#687168]">
                                Browse yearbooks shared by the PRIMUS community.
                            </p>
                        </div>
                        <div className="flex items-center gap-3 border-l-2 border-[#c87551] py-1 pl-4 text-sm text-[#526056]">
                            <BookOpen
                                className="size-4 text-[#52715d]"
                                aria-hidden="true"
                            />
                            <span>
                                <strong className="font-semibold text-[#203b2c]">
                                    {layouts.length}
                                </strong>{' '}
                                {layouts.length === 1 ? 'edition' : 'editions'}
                            </span>
                        </div>
                    </section>

                    <section aria-label="Published yearbooks" className="pt-7">
                        <div className="flex flex-col gap-3 border-b border-[#d6d7cd] pb-4 sm:flex-row sm:items-center sm:justify-between">
                            <h2 className="font-serif text-2xl text-[#203b2c]">
                                Browse editions
                            </h2>
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <label className="flex h-10 items-center gap-2 border border-[#d4d7ce] bg-white px-3 sm:w-64">
                                    <Search
                                        className="size-4 shrink-0 text-[#7b857d]"
                                        aria-hidden="true"
                                    />
                                    <span className="sr-only">
                                        Search yearbooks
                                    </span>
                                    <input
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa19b]"
                                        placeholder="Search editions…"
                                    />
                                </label>
                                <label className="flex h-10 items-center gap-2 border border-[#d4d7ce] bg-white px-3 text-sm text-[#58645b]">
                                    <span className="sr-only">
                                        Filter by year
                                    </span>
                                    <select
                                        value={selectedYear}
                                        onChange={(event) =>
                                            setSelectedYear(event.target.value)
                                        }
                                        className="h-full min-w-28 bg-transparent outline-none"
                                    >
                                        <option value="all">All years</option>
                                        {years.map((year) => (
                                            <option key={year} value={year}>
                                                {year}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                        </div>

                        {visibleLayouts.length > 0 ? (
                            <div className="grid gap-x-5 gap-y-8 pt-6 sm:grid-cols-2 lg:grid-cols-3">
                                {visibleLayouts.map((layout) => (
                                    <PublicLayoutCard key={layout.id} layout={layout} />
                                ))}
                            </div>
                        ) : (
                            <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                                <span className="mb-4 flex size-12 items-center justify-center bg-[#e6ebe3] text-[#52715d]">
                                    <BookOpen
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <h3 className="font-serif text-xl text-[#283c2e]">
                                    {layouts.length === 0
                                        ? 'The collection is getting started.'
                                        : 'No editions found.'}
                                </h3>
                                <p className="mt-2 max-w-sm text-sm leading-6 text-[#7a847c]">
                                    {layouts.length === 0
                                        ? 'Published yearbooks will appear here.'
                                        : 'Try a different title or year.'}
                                </p>
                            </div>
                        )}
                    </section>

                    <footer className="mt-14 border-t border-[#d6d7cd] py-5 text-xs tracking-[0.14em] text-[#788179] uppercase">
                        PRIMUS <span className="px-1 text-[#bd704c]">/</span>{' '}
                        Yearbook archive
                    </footer>
                </div>
            </main>
        </>
    );
}
