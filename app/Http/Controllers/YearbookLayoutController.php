<?php

namespace App\Http\Controllers;

use App\Models\YearbookLayout;
use App\Models\YearbookLayoutNote;
use App\Models\YearbookLayoutRevision;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class YearbookLayoutController extends Controller
{
    public function index(Request $request): Response
    {
        $layouts = $request->user()
            ->yearbookLayouts()
            ->with(['notes.addressingRevision', 'revisions.addressedNotes'])
            ->latest()
            ->get()
            ->map(fn (YearbookLayout $layout) => [
                'id' => $layout->id,
                'title' => $layout->title,
                'schoolYear' => $layout->school_year,
                'fileName' => $layout->original_filename,
                'fileSize' => $layout->file_size,
                'isPublished' => $layout->is_published,
                'status' => $layout->status,
                'updatedAt' => $layout->created_at?->toDateString(),
                'fileUrl' => route('layouts.file', $layout),
                'notes' => $layout->notes->map(fn (YearbookLayoutNote $note) => [
                    'id' => $note->id,
                    'note' => $note->note,
                    'createdAt' => $note->created_at?->format('M j, Y'),
                    'isAddressed' => $note->addressed_at !== null,
                    'addressedInRevision' => $note->addressingRevision?->revision_number,
                ]),
                'revisions' => $layout->revisions->map(fn (YearbookLayoutRevision $revision) => [
                    'id' => $revision->id,
                    'number' => $revision->revision_number,
                    'fileName' => $revision->original_filename,
                    'fileSize' => $revision->file_size,
                    'uploadedAt' => $revision->created_at?->format('M j, Y'),
                    'isCurrent' => $revision->file_path === $layout->file_path,
                    'addressedNotes' => $revision->addressedNotes->map(fn (YearbookLayoutNote $note) => [
                        'id' => $note->id,
                        'note' => $note->note,
                    ]),
                    'fileUrl' => route('layouts.revisions.file', [
                        'layout' => $layout,
                        'revision' => $revision,
                    ]),
                ]),
            ]);

        return Inertia::render('gallery', ['layouts' => $layouts]);
    }

    public function publicIndex(): Response
    {
        $layouts = YearbookLayout::query()
            ->with('notes')
            ->where('is_published', true)
            ->latest()
            ->get()
            ->map(fn (YearbookLayout $layout) => [
                'id' => $layout->id,
                'title' => $layout->title,
                'schoolYear' => $layout->school_year,
                'status' => $layout->status,
                'fileUrl' => route('public-yearbooks.file', $layout),
                'notes' => $layout->notes->map(fn (YearbookLayoutNote $note) => [
                    'id' => $note->id,
                    'note' => $note->note,
                    'createdAt' => $note->created_at?->format('M j, Y'),
                    'isAddressed' => $note->addressed_at !== null,
                ]),
            ]);

        return Inertia::render('public-yearbook', ['layouts' => $layouts]);
    }

    public function publicFile(YearbookLayout $layout): BinaryFileResponse
    {
        abort_unless($layout->is_published, 404);

        return response()->file(Storage::disk('local')->path($layout->file_path), [
            'Content-Type' => 'application/pdf',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function storeNote(Request $request, YearbookLayout $layout): RedirectResponse
    {
        abort_unless($layout->is_published, 404);

        $validated = $request->validate([
            'client_name' => ['nullable', 'string', 'max:120'],
            'note' => ['required', 'string', 'max:3000'],
        ]);

        $layout->notes()->create([
            'client_name' => $validated['client_name'] ?? null,
            'note' => $validated['note'],
        ]);

        return back()->with('success', 'Your note was sent.');
    }

    public function updatePublicStatus(Request $request, YearbookLayout $layout): RedirectResponse
    {
        abort_unless($layout->is_published, 404);

        $validated = $request->validate([
            'status' => ['required', 'in:in_review,approved,needs_revision'],
        ]);

        $layout->update(['status' => $validated['status']]);

        return back()->with('success', 'Review status updated.');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'school_year' => ['required', 'integer', 'between:1900,2200'],
            'pdf' => ['required', 'file', 'mimes:pdf', 'max:51200'],
            'publish_to_clients' => ['sometimes', 'boolean'],
        ]);

        $file = $validated['pdf'];
        $path = $file->store('yearbook-layouts', 'local');

        try {
            DB::transaction(function () use ($request, $validated, $file, $path): void {
                $layout = $request->user()->yearbookLayouts()->create([
                    'title' => $validated['title'],
                    'school_year' => $validated['school_year'],
                    'file_path' => $path,
                    'original_filename' => $file->getClientOriginalName(),
                    'file_size' => $file->getSize(),
                    'is_published' => (bool) ($validated['publish_to_clients'] ?? false),
                    'status' => YearbookLayout::STATUS_IN_REVIEW,
                ]);

                $layout->revisions()->create([
                    'revision_number' => 1,
                    'file_path' => $path,
                    'original_filename' => $file->getClientOriginalName(),
                    'file_size' => $file->getSize(),
                    'uploaded_by' => $request->user()->id,
                ]);
            });
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);

            throw $exception;
        }

        return to_route('dashboard')->with('success', 'Layout added to your gallery.');
    }

    public function storeRevision(Request $request, YearbookLayout $layout): RedirectResponse
    {
        $layout = $request->user()->yearbookLayouts()->findOrFail($layout->id);
        $validated = $request->validate([
            'pdf' => ['required', 'file', 'mimes:pdf', 'max:51200'],
            'addressed_note_ids' => ['sometimes', 'array'],
            'addressed_note_ids.*' => ['integer', 'distinct'],
        ]);

        $rawNoteIds = $validated['addressed_note_ids'] ?? [];
        $noteIds = is_array($rawNoteIds)
            ? array_values(array_unique(array_map('intval', $rawNoteIds)))
            : [];

        if ($noteIds !== [] && $layout->notes()
            ->whereIn('id', $noteIds)
            ->whereNull('addressed_at')
            ->count() !== count($noteIds)) {
            return back()->withErrors([
                'addressed_note_ids' => 'Only unresolved notes for this layout can be selected.',
            ]);
        }

        $file = $validated['pdf'];
        $path = $file->store('yearbook-layouts', 'local');

        try {
            DB::transaction(function () use ($request, $layout, $file, $path, $noteIds): void {
                $revisionNumber = ((int) $layout->revisions()->max('revision_number')) + 1;

                $revision = $layout->revisions()->create([
                    'revision_number' => $revisionNumber,
                    'file_path' => $path,
                    'original_filename' => $file->getClientOriginalName(),
                    'file_size' => $file->getSize(),
                    'uploaded_by' => $request->user()->id,
                ]);

                $layout->update([
                    'file_path' => $path,
                    'original_filename' => $file->getClientOriginalName(),
                    'file_size' => $file->getSize(),
                    'status' => YearbookLayout::STATUS_IN_REVIEW,
                ]);

                if ($noteIds !== []) {
                    $layout->notes()
                        ->whereIn('id', $noteIds)
                        ->whereNull('addressed_at')
                        ->update([
                            'addressed_at' => now(),
                            'addressed_in_revision_id' => $revision->id,
                        ]);
                }
            });
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($path);

            throw $exception;
        }

        return back()->with('success', 'New layout revision uploaded for review.');
    }

    public function revisionFile(Request $request, YearbookLayout $layout, YearbookLayoutRevision $revision): BinaryFileResponse
    {
        $layout = $request->user()->yearbookLayouts()->findOrFail($layout->id);
        $revision = $layout->revisions()->findOrFail($revision->id);

        return response()->file(Storage::disk('local')->path($revision->file_path), [
            'Content-Type' => 'application/pdf',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function file(Request $request, YearbookLayout $layout): BinaryFileResponse
    {
        $layout = $request->user()->yearbookLayouts()->findOrFail($layout->id);

        return response()->file(Storage::path($layout->file_path), [
            'Content-Type' => 'application/pdf',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function destroy(Request $request, YearbookLayout $layout): RedirectResponse
    {
        $layout = $request->user()->yearbookLayouts()->findOrFail($layout->id);

        $revisionPaths = $layout->revisions()->pluck('file_path')->all();
        Storage::disk('local')->delete(array_unique([$layout->file_path, ...$revisionPaths]));
        $layout->delete();

        return to_route('dashboard')->with('success', 'Layout deleted.');
    }

    public function updatePublication(Request $request, YearbookLayout $layout): RedirectResponse
    {
        $layout = $request->user()->yearbookLayouts()->findOrFail($layout->id);
        $validated = $request->validate([
            'is_published' => ['required', 'boolean'],
        ]);

        $layout->update(['is_published' => $validated['is_published']]);

        return back()->with('success', 'Gallery visibility updated.');
    }
}
