<?php

namespace App\Http\Controllers;

use App\Models\YearbookLayout;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
            ->latest()
            ->get()
            ->map(fn (YearbookLayout $layout) => [
                'id' => $layout->id,
                'title' => $layout->title,
                'schoolYear' => $layout->school_year,
                'section' => $layout->section,
                'fileName' => $layout->original_filename,
                'fileSize' => $layout->file_size,
                'isPublished' => $layout->is_published,
                'updatedAt' => $layout->created_at?->toDateString(),
                'fileUrl' => route('layouts.file', $layout),
            ]);

        return Inertia::render('gallery', ['layouts' => $layouts]);
    }

    public function publicIndex(): Response
    {
        $layouts = YearbookLayout::query()
            ->where('is_published', true)
            ->latest()
            ->get()
            ->map(fn (YearbookLayout $layout) => [
                'id' => $layout->id,
                'title' => $layout->title,
                'schoolYear' => $layout->school_year,
                'section' => $layout->section,
                'fileUrl' => route('public-yearbooks.file', $layout),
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

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'school_year' => ['required', 'integer', 'between:1900,2200'],
            'section' => ['required', 'string', 'max:120'],
            'pdf' => ['required', 'file', 'mimes:pdf', 'max:51200'],
            'publish_to_clients' => ['sometimes', 'boolean'],
        ]);

        $file = $validated['pdf'];
        $path = $file->store('yearbook-layouts', 'local');

        $request->user()->yearbookLayouts()->create([
            'title' => $validated['title'],
            'school_year' => $validated['school_year'],
            'section' => $validated['section'],
            'file_path' => $path,
            'original_filename' => $file->getClientOriginalName(),
            'file_size' => $file->getSize(),
            'is_published' => (bool) ($validated['publish_to_clients'] ?? false),
        ]);

        return to_route('dashboard')->with('success', 'Layout added to your gallery.');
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

        Storage::disk('local')->delete($layout->file_path);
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
