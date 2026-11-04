import { Form, Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowUpRight,
    BookOpen,
    Check,
    EyeOff,
    FileUp,
    FolderOpen,
    Globe2,
    Search,
    Trash2,
} from 'lucide-react';
import { useState, type DragEvent, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import PdfFirstPagePreview from '@/components/pdf-first-page-preview';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { dashboard } from '@/routes';

type LayoutRecord = {
    id: number;
    title: string;
    schoolYear: number;
    section: string;
    fileName: string;
    fileSize: number;
    isPublished: boolean;
    updatedAt: string | null;
    fileUrl: string;
};

type UploadData = {
    title: string;
    school_year: string;
    section: string;
    pdf: File | null;
    publish_to_clients: boolean;
};

function formatFileSize(bytes: number): string {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Gallery({ layouts }: { layouts: LayoutRecord[] }) {
    const [search, setSearch] = useState('');
    const [dragging, setDragging] = useState(false);
    const upload = useForm<UploadData>({
        title: '',
        school_year: new Date().getFullYear().toString(),
        section: '',
        pdf: null,
        publish_to_clients: false,
    });

    const visibleLayouts = layouts.filter((layout) =>
        `${layout.title} ${layout.section} ${layout.schoolYear}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
    );

    function submitUpload(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        upload.post('/yearbook-layouts', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => upload.reset('title', 'section', 'pdf'),
        });
    }

    function acceptDrop(event: DragEvent<HTMLLabelElement>) {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];

        if (file) {
            upload.setData('pdf', file);
        }
    }

    return (
        <>
            <Head title="Yearbook gallery" />
            <main className="min-h-full bg-[#f3f1e9] px-4 py-6 text-[#202923] sm:px-7 lg:px-10 lg:py-9">
                <div className="mx-auto max-w-370">
                    <header className="flex flex-col gap-6 border-b border-[#d6d7cd] pb-7 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-[#52715d]">
                                PRIMUS{' '}
                                <span className="px-1 text-[#bd704c]">/</span>{' '}
                                YEARBOOK ARCHIVE
                            </p>
                            <h1 className="font-serif text-4xl leading-[1.05] text-[#203b2c] sm:text-5xl">
                                Every year,{' '}
                                <span className="italic">kept.</span>
                            </h1>
                            <p className="mt-3 max-w-lg text-sm leading-6 text-[#687168]">
                                A home for the layouts, stories, and little
                                details that make each year yours.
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
                                {layouts.length === 1 ? 'layout' : 'layouts'} in
                                your archive
                            </span>
                        </div>
                    </header>

                    <div className="grid gap-8 pt-7 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
                        <aside className="self-start lg:sticky lg:top-6">
                            <div className="flex items-center gap-2 border-b border-[#d6d7cd] pb-3">
                                <FileUp
                                    className="size-4 text-[#bd704c]"
                                    aria-hidden="true"
                                />
                                <h2 className="text-sm font-semibold text-[#203b2c]">
                                    Add a layout
                                </h2>
                            </div>
                            <form
                                onSubmit={submitUpload}
                                className="grid gap-4 pt-4"
                            >
                                <label className="grid gap-1.5 text-xs font-medium text-[#58645b]">
                                    Layout name
                                    <input
                                        value={upload.data.title}
                                        onChange={(event) =>
                                            upload.setData(
                                                'title',
                                                event.target.value,
                                            )
                                        }
                                        className="h-10 min-w-0 border border-[#d4d7ce] bg-white px-3 text-sm text-[#202923] outline-none focus:border-[#52715d] focus:ring-2 focus:ring-[#52715d]/15"
                                        placeholder="The class of 2026"
                                        required
                                    />
                                    {upload.errors.title && (
                                        <span className="text-[#b13e31]">
                                            {upload.errors.title}
                                        </span>
                                    )}
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="grid gap-1.5 text-xs font-medium text-[#58645b]">
                                        School year
                                        <input
                                            type="number"
                                            min="1900"
                                            max="2200"
                                            value={upload.data.school_year}
                                            onChange={(event) =>
                                                upload.setData(
                                                    'school_year',
                                                    event.target.value,
                                                )
                                            }
                                            className="h-10 min-w-0 border border-[#d4d7ce] bg-white px-3 text-sm text-[#202923] outline-none focus:border-[#52715d] focus:ring-2 focus:ring-[#52715d]/15"
                                            required
                                        />
                                        {upload.errors.school_year && (
                                            <span className="text-[#b13e31]">
                                                {upload.errors.school_year}
                                            </span>
                                        )}
                                    </label>
                                    <label className="grid gap-1.5 text-xs font-medium text-[#58645b]">
                                        Section
                                        <input
                                            value={upload.data.section}
                                            onChange={(event) =>
                                                upload.setData(
                                                    'section',
                                                    event.target.value,
                                                )
                                            }
                                            className="h-10 min-w-0 border border-[#d4d7ce] bg-white px-3 text-sm text-[#202923] outline-none focus:border-[#52715d] focus:ring-2 focus:ring-[#52715d]/15"
                                            placeholder="Seniors"
                                            required
                                        />
                                        {upload.errors.section && (
                                            <span className="text-[#b13e31]">
                                                {upload.errors.section}
                                            </span>
                                        )}
                                    </label>
                                </div>
                                <label className="flex items-center gap-2 text-sm text-[#58645b]">
                                    <input
                                        type="checkbox"
                                        checked={upload.data.publish_to_clients}
                                        onChange={(event) =>
                                            upload.setData(
                                                'publish_to_clients',
                                                event.target.checked,
                                            )
                                        }
                                        className="size-4 accent-[#203b2c]"
                                    />
                                    Publish to client gallery
                                </label>
                                <label
                                    onDragOver={(event) => {
                                        event.preventDefault();
                                        setDragging(true);
                                    }}
                                    onDragLeave={() => setDragging(false)}
                                    onDrop={acceptDrop}
                                    className={`relative grid min-h-32 cursor-pointer place-items-center border border-dashed px-4 py-5 text-center transition-colors ${dragging ? 'border-[#52715d] bg-[#e8eee8]' : 'border-[#c9cec5] bg-white hover:border-[#52715d]'}`}
                                >
                                    <input
                                        type="file"
                                        accept="application/pdf,.pdf"
                                        onChange={(event) =>
                                            upload.setData(
                                                'pdf',
                                                event.target.files?.[0] ?? null,
                                            )
                                        }
                                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                                        required
                                    />
                                    <span className="pointer-events-none grid justify-items-center gap-2">
                                        {upload.data.pdf ? (
                                            <Check
                                                className="size-5 text-[#52715d]"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <FileUp
                                                className="size-5 text-[#bd704c]"
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span className="max-w-full truncate text-sm font-medium text-[#354139]">
                                            {upload.data.pdf?.name ??
                                                'Choose a PDF or drop it here'}
                                        </span>
                                        <span className="text-xs text-[#89918b]">
                                            PDF · up to 50 MB
                                        </span>
                                    </span>
                                    {upload.errors.pdf && (
                                        <span className="mt-2 text-xs text-[#b13e31]">
                                            {upload.errors.pdf}
                                        </span>
                                    )}
                                </label>
                                <button
                                    type="submit"
                                    disabled={upload.processing}
                                    className="flex h-11 items-center justify-center gap-2 bg-[#203b2c] px-4 text-sm font-medium text-white transition-colors hover:bg-[#31543e] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <FileUp
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {upload.processing
                                        ? 'Adding layout…'
                                        : 'Add to gallery'}
                                </button>
                            </form>
                            <p className="mt-3 text-xs leading-5 text-[#7b857d]">
                                Only published layouts appear in the client
                                gallery.
                            </p>
                        </aside>

                        <section
                            aria-label="Yearbook layouts"
                            className="min-w-0"
                        >
                            <div className="flex flex-col gap-4 border-b border-[#d6d7cd] pb-4 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <p className="text-[10px] font-semibold tracking-[0.16em] text-[#bd704c] uppercase">
                                        The collection
                                    </p>
                                    <h2 className="mt-1 font-serif text-2xl text-[#203b2c]">
                                        Yearbook layouts
                                    </h2>
                                </div>
                                <label className="flex h-10 w-full items-center gap-2 border border-[#d4d7ce] bg-white px-3 sm:max-w-xs">
                                    <Search
                                        className="size-4 shrink-0 text-[#7b857d]"
                                        aria-hidden="true"
                                    />
                                    <span className="sr-only">
                                        Search layouts
                                    </span>
                                    <input
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                        className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa19b]"
                                        placeholder="Search layouts…"
                                    />
                                </label>
                            </div>

                            {visibleLayouts.length > 0 ? (
                                <div className="grid gap-x-5 gap-y-7 pt-5 sm:grid-cols-2 xl:grid-cols-3">
                                    {visibleLayouts.map((layout) => (
                                        <article
                                            key={layout.id}
                                            className="group min-w-0"
                                        >
                                            <Link
                                                href={layout.fileUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                aria-label={`Open ${layout.title} PDF`}
                                                className="relative block aspect-[1.34/1] overflow-hidden border border-[#d5d8cf] bg-[#e6e5dc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52715d]"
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
                                            </Link>
                                            <div className="flex items-start justify-between gap-3 pt-3">
                                                <div className="min-w-0">
                                                    <h3 className="truncate text-sm font-semibold text-[#283c2e]">
                                                        {layout.title}
                                                    </h3>
                                                    <p className="mt-1 truncate text-xs text-[#788179]">
                                                        {layout.section}{' '}
                                                        <span className="px-1 text-[#bd704c]">
                                                            /
                                                        </span>{' '}
                                                        {layout.schoolYear}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1">
                                                    <span className="pt-0.5 text-xs text-[#89918b] tabular-nums">
                                                        {formatFileSize(
                                                            layout.fileSize,
                                                        )}
                                                    </span>
                                                    <Form
                                                        action={`/yearbook-layouts/${layout.id}/publication`}
                                                        method="patch"
                                                        options={{
                                                            preserveScroll: true,
                                                        }}
                                                        className="contents"
                                                    >
                                                        <input
                                                            type="hidden"
                                                            name="is_published"
                                                            value={
                                                                layout.isPublished
                                                                    ? '0'
                                                                    : '1'
                                                            }
                                                        />
                                                        <Button
                                                            type="submit"
                                                            variant="ghost"
                                                            size="sm"
                                                            aria-label={
                                                                layout.isPublished
                                                                    ? `Remove ${layout.title} from client gallery`
                                                                    : `Publish ${layout.title} to client gallery`
                                                            }
                                                            title={
                                                                layout.isPublished
                                                                    ? 'Remove from client gallery'
                                                                    : 'Publish to client gallery'
                                                            }
                                                            className="size-8 px-0 text-[#89918b] hover:bg-[#e8eee8] hover:text-[#31543e]"
                                                        >
                                                            {layout.isPublished ? (
                                                                <EyeOff
                                                                    className="size-4"
                                                                    aria-hidden="true"
                                                                />
                                                            ) : (
                                                                <Globe2
                                                                    className="size-4"
                                                                    aria-hidden="true"
                                                                />
                                                            )}
                                                        </Button>
                                                    </Form>
                                                    <Dialog>
                                                        <DialogTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                aria-label={`Delete ${layout.title}`}
                                                                title="Delete layout"
                                                                className="size-8 px-0 text-[#89918b] hover:bg-[#f4e9e5] hover:text-[#a54c3c]"
                                                            >
                                                                <Trash2
                                                                    className="size-4"
                                                                    aria-hidden="true"
                                                                />
                                                            </Button>
                                                        </DialogTrigger>
                                                        <DialogContent>
                                                            <DialogTitle>
                                                                Delete this
                                                                layout?
                                                            </DialogTitle>
                                                            <DialogDescription>
                                                                “{layout.title}”
                                                                and its uploaded
                                                                PDF will be
                                                                permanently
                                                                removed from
                                                                your gallery.
                                                            </DialogDescription>
                                                            <DialogFooter className="gap-2">
                                                                <DialogClose
                                                                    asChild
                                                                >
                                                                    <Button variant="secondary">
                                                                        Cancel
                                                                    </Button>
                                                                </DialogClose>
                                                                <Form
                                                                    action={`/yearbook-layouts/${layout.id}`}
                                                                    method="delete"
                                                                    options={{
                                                                        preserveScroll: true,
                                                                    }}
                                                                    className="contents"
                                                                >
                                                                    {({
                                                                        processing,
                                                                    }) => (
                                                                        <Button
                                                                            type="submit"
                                                                            variant="destructive"
                                                                            disabled={
                                                                                processing
                                                                            }
                                                                        >
                                                                            {processing
                                                                                ? 'Deleting…'
                                                                                : 'Delete layout'}
                                                                        </Button>
                                                                    )}
                                                                </Form>
                                                            </DialogFooter>
                                                        </DialogContent>
                                                    </Dialog>
                                                </div>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                                    <span className="mb-4 flex size-12 items-center justify-center bg-[#e6ebe3] text-[#52715d]">
                                        <FolderOpen
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <h3 className="font-serif text-xl text-[#283c2e]">
                                        {layouts.length === 0
                                            ? 'Your archive starts here.'
                                            : 'No layouts found.'}
                                    </h3>
                                    <p className="mt-2 max-w-sm text-sm leading-6 text-[#7a847c]">
                                        {layouts.length === 0
                                            ? 'Add your first yearbook PDF and see it take its place in the collection.'
                                            : 'Try another title, section, or year.'}
                                    </p>
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </main>
        </>
    );
}

Gallery.layout = {
    breadcrumbs: [{ title: 'Yearbook gallery', href: dashboard() }],
};
