<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\YearbookLayout;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_unverified_users_can_visit_the_dashboard_and_settings()
    {
        $user = User::factory()->unverified()->create();
        $this->actingAs($user);

        $this->get(route('dashboard'))->assertOk();
        $this->get(route('appearance.edit'))->assertOk();
    }

    public function test_yearbook_layouts_page_displays_only_the_current_users_layouts()
    {
        $user = User::factory()->create();
        $user->yearbookLayouts()->create([
            'title' => 'My Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/mine.pdf',
            'original_filename' => 'mine.pdf',
            'file_size' => 1024,
        ]);
        User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Another Yearbook',
            'school_year' => 2025,
            'file_path' => 'yearbook-layouts/other.pdf',
            'original_filename' => 'other.pdf',
            'file_size' => 2048,
        ]);

        $this->actingAs($user)
            ->get(route('layouts.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('gallery')
                ->has('layouts', 1)
                ->where('layouts.0.title', 'My Yearbook'));
    }

    public function test_guest_gallery_displays_only_published_layouts()
    {
        $published = User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Published Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/published.pdf',
            'original_filename' => 'published.pdf',
            'file_size' => 1024,
            'is_published' => true,
        ]);
        $published->notes()->create([
            'client_name' => 'Jordan',
            'note' => 'Please update the caption on page 4.',
        ]);
        User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Private Yearbook',
            'school_year' => 2025,
            'file_path' => 'yearbook-layouts/private.pdf',
            'original_filename' => 'private.pdf',
            'file_size' => 2048,
            'is_published' => false,
        ]);

        $this->get(route('public-yearbooks.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('public-yearbook')
                ->has('layouts', 1)
                ->where('layouts.0.title', $published->title)
                ->where('layouts.0.status', YearbookLayout::STATUS_IN_REVIEW)
                ->has('layouts.0.notes', 1)
                ->where('layouts.0.notes.0.note', 'Please update the caption on page 4.')
                ->where('layouts.0.notes.0.isAddressed', false));
    }

    public function test_guest_can_view_published_layout_files_but_not_private_files()
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $published = $user->yearbookLayouts()->create([
            'title' => 'Published Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/published.pdf',
            'original_filename' => 'published.pdf',
            'file_size' => 4,
            'is_published' => true,
        ]);
        $private = $user->yearbookLayouts()->create([
            'title' => 'Private Yearbook',
            'school_year' => 2025,
            'file_path' => 'yearbook-layouts/private.pdf',
            'original_filename' => 'private.pdf',
            'file_size' => 4,
            'is_published' => false,
        ]);
        Storage::disk('local')->put($published->file_path, '%PDF');
        Storage::disk('local')->put($private->file_path, '%PDF');

        $this->get(route('public-yearbooks.file', $published))
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');
        $this->get(route('public-yearbooks.file', $private))->assertNotFound();
    }

    public function test_guest_can_add_a_note_to_a_published_layout()
    {
        $layout = User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Published Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/published.pdf',
            'original_filename' => 'published.pdf',
            'file_size' => 1024,
            'is_published' => true,
        ]);

        $this->from(route('public-yearbooks.index'))
            ->post(route('public-yearbooks.notes.store', $layout), [
                'client_name' => 'Jordan',
                'note' => 'Please update the caption on page 4.',
            ])
            ->assertRedirect(route('public-yearbooks.index'));

        $this->assertDatabaseHas('yearbook_layout_notes', [
            'yearbook_layout_id' => $layout->id,
            'client_name' => 'Jordan',
            'note' => 'Please update the caption on page 4.',
        ]);
    }

    public function test_guest_cannot_add_a_note_to_an_unpublished_layout()
    {
        $layout = User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Private Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/private.pdf',
            'original_filename' => 'private.pdf',
            'file_size' => 1024,
            'is_published' => false,
        ]);

        $this->post(route('public-yearbooks.notes.store', $layout), [
            'note' => 'A note for a private layout.',
        ])->assertNotFound();

        $this->assertDatabaseCount('yearbook_layout_notes', 0);
    }

    public function test_guest_can_update_the_status_of_a_published_layout()
    {
        $layout = User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Published Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/published.pdf',
            'original_filename' => 'published.pdf',
            'file_size' => 1024,
            'is_published' => true,
        ]);

        $this->patch(route('public-yearbooks.status.update', $layout), [
            'status' => YearbookLayout::STATUS_APPROVED,
        ])->assertRedirect();

        $this->assertDatabaseHas('yearbook_layouts', [
            'id' => $layout->id,
            'status' => YearbookLayout::STATUS_APPROVED,
        ]);
    }

    public function test_guest_cannot_update_the_status_of_an_unpublished_layout()
    {
        $layout = User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Private Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/private.pdf',
            'original_filename' => 'private.pdf',
            'file_size' => 1024,
            'is_published' => false,
        ]);

        $this->patch(route('public-yearbooks.status.update', $layout), [
            'status' => YearbookLayout::STATUS_NEEDS_REVISION,
        ])->assertNotFound();

        $this->assertDatabaseHas('yearbook_layouts', [
            'id' => $layout->id,
            'status' => YearbookLayout::STATUS_IN_REVIEW,
        ]);
    }

    public function test_layout_owner_can_read_client_notes_in_their_gallery()
    {
        $user = User::factory()->create();
        $layout = $user->yearbookLayouts()->create([
            'title' => 'My Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/mine.pdf',
            'original_filename' => 'mine.pdf',
            'file_size' => 1024,
            'is_published' => true,
        ]);
        $layout->notes()->create([
            'client_name' => 'Jordan',
            'note' => 'Please update the caption on page 4.',
        ]);

        $this->actingAs($user)
            ->get(route('layouts.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('gallery')
                ->where('layouts.0.notes.0.note', 'Please update the caption on page 4.')
                ->missing('layouts.0.notes.0.clientName'));
    }

    public function test_layout_owner_can_upload_a_revision_and_keep_the_previous_pdf()
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $layout = $user->yearbookLayouts()->create([
            'title' => 'Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/yearbook-r1.pdf',
            'original_filename' => 'yearbook-r1.pdf',
            'file_size' => 4,
            'status' => YearbookLayout::STATUS_APPROVED,
        ]);
        $firstRevision = $layout->revisions()->create([
            'revision_number' => 1,
            'file_path' => $layout->file_path,
            'original_filename' => $layout->original_filename,
            'file_size' => $layout->file_size,
            'uploaded_by' => $user->id,
        ]);
        $addressedNote = $layout->notes()->create([
            'client_name' => 'Jordan',
            'note' => 'Update the page 4 caption.',
        ]);
        $unaddressedNote = $layout->notes()->create([
            'client_name' => 'Taylor',
            'note' => 'Please check the page 6 crop.',
        ]);
        Storage::disk('local')->put($layout->file_path, '%PDF');

        $this->actingAs($user)
            ->post(route('layouts.revisions.store', $layout), [
                'pdf' => UploadedFile::fake()->create('yearbook-r2.pdf', 500, 'application/pdf'),
                'addressed_note_ids' => [$addressedNote->id],
            ])
            ->assertRedirect();

        $layout->refresh();
        $secondRevision = $layout->revisions()->where('revision_number', 2)->firstOrFail();

        $this->assertSame(YearbookLayout::STATUS_IN_REVIEW, $layout->status);
        $this->assertSame('yearbook-r2.pdf', $layout->original_filename);
        $this->assertSame($secondRevision->id, $addressedNote->fresh()->addressed_in_revision_id);
        $this->assertNotNull($addressedNote->fresh()->addressed_at);
        $this->assertNull($unaddressedNote->fresh()->addressed_at);
        $this->assertTrue(Storage::disk('local')->exists($firstRevision->file_path));
        $this->assertTrue(Storage::disk('local')->exists($secondRevision->file_path));
        $this->assertDatabaseHas('yearbook_layout_revisions', [
            'id' => $firstRevision->id,
            'revision_number' => 1,
            'file_path' => 'yearbook-layouts/yearbook-r1.pdf',
        ]);

        $this->actingAs($user)
            ->get(route('layouts.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('layouts.0.notes.0.isAddressed', true)
                ->where('layouts.0.notes.0.addressedInRevision', 2)
                ->missing('layouts.0.notes.0.clientName')
                ->where('layouts.0.revisions.0.addressedNotes.0.note', 'Update the page 4 caption.')
                ->missing('layouts.0.revisions.0.addressedNotes.0.clientName'));

        $this->actingAs($user)
            ->get(route('layouts.revisions.file', [$layout, $firstRevision]))
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');
    }

    public function test_users_cannot_upload_revisions_to_another_owners_layout()
    {
        Storage::fake('local');
        $layout = User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Private Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/private.pdf',
            'original_filename' => 'private.pdf',
            'file_size' => 4,
        ]);
        Storage::disk('local')->put($layout->file_path, '%PDF');

        $this->actingAs(User::factory()->create())
            ->post(route('layouts.revisions.store', $layout), [
                'pdf' => UploadedFile::fake()->create('replacement.pdf', 100, 'application/pdf'),
            ])
            ->assertNotFound();

        $this->assertDatabaseCount('yearbook_layout_revisions', 0);
        $this->assertTrue(Storage::disk('local')->exists($layout->file_path));
    }

    public function test_revision_upload_cannot_address_notes_from_another_layout()
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $layout = $user->yearbookLayouts()->create([
            'title' => 'Layout A',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/layout-a.pdf',
            'original_filename' => 'layout-a.pdf',
            'file_size' => 4,
        ]);
        $otherLayout = $user->yearbookLayouts()->create([
            'title' => 'Layout B',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/layout-b.pdf',
            'original_filename' => 'layout-b.pdf',
            'file_size' => 4,
        ]);
        $otherNote = $otherLayout->notes()->create(['note' => 'Note for layout B.']);
        Storage::disk('local')->put($layout->file_path, '%PDF');

        $this->actingAs($user)
            ->from(route('layouts.index'))
            ->post(route('layouts.revisions.store', $layout), [
                'pdf' => UploadedFile::fake()->create('layout-a-r2.pdf', 100, 'application/pdf'),
                'addressed_note_ids' => [$otherNote->id],
            ])
            ->assertSessionHasErrors('addressed_note_ids');

        $this->assertDatabaseCount('yearbook_layout_revisions', 0);
        $this->assertNull($otherNote->fresh()->addressed_at);
    }

    public function test_layout_owner_can_change_client_gallery_visibility()
    {
        $user = User::factory()->create();
        $layout = $user->yearbookLayouts()->create([
            'title' => 'Yearbook',
            'school_year' => 2026,
            'file_path' => 'yearbook-layouts/yearbook.pdf',
            'original_filename' => 'yearbook.pdf',
            'file_size' => 4,
        ]);

        $this->actingAs($user)
            ->patch(route('layouts.publication.update', $layout), ['is_published' => true])
            ->assertRedirect();

        $this->assertDatabaseHas('yearbook_layouts', [
            'id' => $layout->id,
            'is_published' => true,
        ]);
    }

    public function test_authenticated_users_can_upload_and_preview_a_layout()
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $this->actingAs($user);

        $response = $this->post(route('layouts.store'), [
            'title' => 'The Class of 2026',
            'school_year' => 2026,
            'pdf' => UploadedFile::fake()->create('layout.pdf', 300, 'application/pdf'),
            'publish_to_clients' => true,
        ]);

        $response->assertRedirect(route('dashboard'));
        $this->assertDatabaseHas('yearbook_layouts', [
            'user_id' => $user->id,
            'title' => 'The Class of 2026',
            'school_year' => 2026,
            'is_published' => true,
            'status' => YearbookLayout::STATUS_IN_REVIEW,
        ]);

        $layout = YearbookLayout::firstOrFail();
        $this->assertTrue(Storage::disk('local')->exists($layout->file_path));
        $this->assertDatabaseHas('yearbook_layout_revisions', [
            'yearbook_layout_id' => $layout->id,
            'revision_number' => 1,
            'file_path' => $layout->file_path,
        ]);

        $this->get(route('layouts.file', $layout))
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');
    }

    public function test_users_cannot_view_another_users_layout_file()
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $layout = $owner->yearbookLayouts()->create([
            'title' => 'Private layout',
            'school_year' => 2025,
            'file_path' => 'yearbook-layouts/private.pdf',
            'original_filename' => 'private.pdf',
            'file_size' => 4,
        ]);
        Storage::disk('local')->put($layout->file_path, '%PDF');

        $this->actingAs(User::factory()->create())
            ->get(route('layouts.file', $layout))
            ->assertNotFound();
    }

    public function test_users_can_delete_their_layout_and_uploaded_file()
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $layout = $user->yearbookLayouts()->create([
            'title' => 'Layout to remove',
            'school_year' => 2025,
            'file_path' => 'yearbook-layouts/remove-r2.pdf',
            'original_filename' => 'remove-r2.pdf',
            'file_size' => 4,
        ]);
        $layout->revisions()->createMany([
            [
                'revision_number' => 1,
                'file_path' => 'yearbook-layouts/remove-r1.pdf',
                'original_filename' => 'remove-r1.pdf',
                'file_size' => 4,
                'uploaded_by' => $user->id,
            ],
            [
                'revision_number' => 2,
                'file_path' => $layout->file_path,
                'original_filename' => $layout->original_filename,
                'file_size' => $layout->file_size,
                'uploaded_by' => $user->id,
            ],
        ]);
        Storage::disk('local')->put('yearbook-layouts/remove-r1.pdf', '%PDF');
        Storage::disk('local')->put($layout->file_path, '%PDF');

        $this->actingAs($user)
            ->delete(route('layouts.destroy', $layout))
            ->assertRedirect(route('dashboard'));

        $this->assertDatabaseMissing('yearbook_layouts', ['id' => $layout->id]);
        $this->assertFalse(Storage::disk('local')->exists('yearbook-layouts/remove-r1.pdf'));
        $this->assertFalse(Storage::disk('local')->exists('yearbook-layouts/remove-r2.pdf'));
    }

    public function test_users_cannot_delete_another_users_layout()
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $layout = $owner->yearbookLayouts()->create([
            'title' => 'Private layout',
            'school_year' => 2025,
            'file_path' => 'yearbook-layouts/private.pdf',
            'original_filename' => 'private.pdf',
            'file_size' => 4,
        ]);
        Storage::disk('local')->put($layout->file_path, '%PDF');

        $this->actingAs(User::factory()->create())
            ->delete(route('layouts.destroy', $layout))
            ->assertNotFound();

        $this->assertDatabaseHas('yearbook_layouts', ['id' => $layout->id]);
        $this->assertTrue(Storage::disk('local')->exists('yearbook-layouts/private.pdf'));
    }
}
