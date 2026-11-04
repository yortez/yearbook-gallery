import { useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type UploadData = {
    title: string;
    school_year: string;
    section: string;
    revision: string;
    pdf: File | null;
};

const fieldClassName =
    'h-10 rounded-md border-line bg-white px-3 text-[13px] text-ink shadow-none placeholder:text-ink-faint focus-visible:border-ink focus-visible:ring-ink/15';

const labelClassName = 'text-[12px] font-medium text-ink-soft';

function FieldError({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return <span className="text-[12px] text-destructive">{message}</span>;
}

export function ProofUploadDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const form = useForm<UploadData>({
        title: '',
        school_year: new Date().getFullYear().toString(),
        section: '',
        revision: '',
        pdf: null,
    });

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        form.post('/proofs', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onOpenChange(false);
            },
        });
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="gap-5 sm:max-w-xl">
                <DialogHeader className="gap-1.5">
                    <DialogTitle className="text-[19px] leading-tight font-semibold tracking-[-0.015em] text-ink">
                        Upload a proof
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-5 text-ink-muted">
                        Add a print PDF to the review queue. The revision label
                        can be changed later.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="grid gap-4">
                    <div className="grid gap-1.5">
                        <Label htmlFor="proof-title" className={labelClassName}>
                            Proof title
                        </Label>
                        <Input
                            id="proof-title"
                            value={form.data.title}
                            onChange={(event) =>
                                form.setData('title', event.target.value)
                            }
                            placeholder="Spring annual"
                            required
                            aria-invalid={Boolean(form.errors.title)}
                            className={fieldClassName}
                        />
                        <FieldError message={form.errors.title} />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="proof-year"
                                className={labelClassName}
                            >
                                School year
                            </Label>
                            <Input
                                id="proof-year"
                                type="number"
                                min={1900}
                                max={2200}
                                value={form.data.school_year}
                                onChange={(event) =>
                                    form.setData(
                                        'school_year',
                                        event.target.value,
                                    )
                                }
                                required
                                aria-invalid={Boolean(form.errors.school_year)}
                                className={fieldClassName}
                            />
                            <FieldError message={form.errors.school_year} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="proof-section"
                                className={labelClassName}
                            >
                                Section
                            </Label>
                            <Input
                                id="proof-section"
                                value={form.data.section}
                                onChange={(event) =>
                                    form.setData('section', event.target.value)
                                }
                                placeholder="Senior portraits"
                                required
                                aria-invalid={Boolean(form.errors.section)}
                                className={fieldClassName}
                            />
                            <FieldError message={form.errors.section} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="proof-revision"
                                className={labelClassName}
                            >
                                Revision
                            </Label>
                            <Input
                                id="proof-revision"
                                value={form.data.revision}
                                onChange={(event) =>
                                    form.setData('revision', event.target.value)
                                }
                                placeholder="R1"
                                aria-invalid={Boolean(form.errors.revision)}
                                className={fieldClassName}
                            />
                            <FieldError message={form.errors.revision} />
                        </div>
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="proof-pdf" className={labelClassName}>
                            PDF file
                        </Label>
                        <Input
                            id="proof-pdf"
                            type="file"
                            accept="application/pdf,.pdf"
                            onChange={(event) =>
                                form.setData(
                                    'pdf',
                                    event.target.files?.[0] ?? null,
                                )
                            }
                            required
                            aria-invalid={Boolean(form.errors.pdf)}
                            className="h-10 cursor-pointer rounded-md border-line bg-white text-[12px] text-ink-soft shadow-none file:mr-3 file:h-full file:border-0 file:border-r file:border-line file:bg-paper file:px-3 file:text-[12px] file:font-medium file:text-ink-body"
                        />
                        <FieldError message={form.errors.pdf} />
                        <span className="text-[11.5px] text-ink-muted">
                            PDF only, up to 50 MB.
                        </span>
                    </div>

                    <DialogFooter className="gap-2 pt-1">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="h-9 rounded-md border-line px-4 text-[13px] text-ink-body hover:border-ink/40 hover:bg-transparent"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="h-9 rounded-md bg-ink px-4 text-[13px] font-medium text-paper hover:bg-ink-body"
                        >
                            {form.processing ? 'Uploading…' : 'Add to library'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
