<?php

namespace App\Http\Controllers;

use App\Models\Proof;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ProofController extends Controller
{
    public function index(Request $request): Response
    {
        $proofs = $request->user()
            ->proofs()
            ->latest('updated_at')
            ->get()
            ->map(fn (Proof $proof) => [
                'id' => $proof->id,
                'title' => $proof->title,
                'schoolYear' => $proof->school_year,
                'section' => $proof->section,
                'revision' => $proof->revision,
                'status' => $proof->status,
                'openIssues' => $proof->open_issues,
                'checkedItems' => $proof->checked_items,
                'updatedAt' => $proof->updated_at?->format('M j'),
            ]);

        return Inertia::render('dashboard', [
            'proofs' => $proofs,
            'checklistTotal' => Proof::CHECKLIST_ITEMS,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'school_year' => ['required', 'integer', 'between:1900,2200'],
            'section' => ['required', 'string', 'max:120'],
            'revision' => ['nullable', 'string', 'max:20'],
            'pdf' => ['required', 'file', 'mimes:pdf', 'max:51200'],
        ]);

        $file = $validated['pdf'];

        $request->user()->proofs()->create([
            'title' => $validated['title'],
            'school_year' => $validated['school_year'],
            'section' => $validated['section'],
            'revision' => $validated['revision'] ?? null,
            'status' => Proof::STATUS_IN_REVIEW,
            'file_path' => $file->store('proofs', 'local'),
            'original_filename' => $file->getClientOriginalName(),
            'file_size' => $file->getSize(),
        ]);

        return to_route('proofs.index')->with('success', 'Proof added to your review queue.');
    }

    public function file(Request $request, Proof $proof): BinaryFileResponse
    {
        $ownedProof = $request->user()->proofs()->findOrFail($proof->id);

        return response()->file(Storage::disk('local')->path($ownedProof->file_path), [
            'Content-Type' => 'application/pdf',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
