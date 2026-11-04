<?php

namespace Tests\Feature;

use App\Models\Proof;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProofLibraryTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_open_the_proof_library(): void
    {
        $this->get(route('proofs.index'))->assertRedirect(route('login'));
    }

    public function test_the_library_only_lists_the_current_users_proofs(): void
    {
        $user = User::factory()->create();
        Proof::factory()->for($user)->create([
            'title' => 'Spring annual',
            'school_year' => 2026,
        ]);
        Proof::factory()->create(['title' => 'Someone else']);

        $this->actingAs($user)
            ->get(route('proofs.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('checklistTotal', Proof::CHECKLIST_ITEMS)
                ->has('proofs', 1)
                ->where('proofs.0.title', 'Spring annual')
                ->where('proofs.0.status', Proof::STATUS_IN_REVIEW)
                ->where('proofs.0.checkedItems', 0));
    }

    public function test_users_can_add_a_proof(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('proofs.store'), [
                'title' => 'Fall athletics',
                'school_year' => 2026,
                'section' => 'Athletics',
                'revision' => 'R3',
                'pdf' => UploadedFile::fake()->create('fall-athletics.pdf', 200, 'application/pdf'),
            ])
            ->assertRedirect(route('proofs.index'));

        $proof = Proof::firstOrFail();

        $this->assertSame($user->id, $proof->user_id);
        $this->assertSame('R3', $proof->revision);
        $this->assertSame(Proof::STATUS_IN_REVIEW, $proof->status);
        $this->assertTrue(Storage::disk('local')->exists($proof->file_path));
    }

    public function test_a_proof_requires_a_pdf(): void
    {
        Storage::fake('local');

        $this->actingAs(User::factory()->create())
            ->post(route('proofs.store'), [
                'title' => 'Fall athletics',
                'school_year' => 2026,
                'section' => 'Athletics',
            ])
            ->assertSessionHasErrors('pdf');
    }

    public function test_proof_files_are_private_to_their_owner(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $proof = Proof::factory()->for($owner)->create();
        Storage::disk('local')->put($proof->file_path, '%PDF');

        $this->actingAs($owner)
            ->get(route('proofs.file', $proof))
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');

        $this->actingAs(User::factory()->create())
            ->get(route('proofs.file', $proof))
            ->assertNotFound();
    }
}
