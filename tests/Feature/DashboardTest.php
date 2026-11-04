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
            'section' => 'Seniors',
            'file_path' => 'yearbook-layouts/mine.pdf',
            'original_filename' => 'mine.pdf',
            'file_size' => 1024,
        ]);
        User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Another Yearbook',
            'school_year' => 2025,
            'section' => 'Juniors',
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
            'section' => 'Seniors',
            'file_path' => 'yearbook-layouts/published.pdf',
            'original_filename' => 'published.pdf',
            'file_size' => 1024,
            'is_published' => true,
        ]);
        User::factory()->create()->yearbookLayouts()->create([
            'title' => 'Private Yearbook',
            'school_year' => 2025,
            'section' => 'Juniors',
            'file_path' => 'yearbook-layouts/private.pdf',
            'original_filename' => 'private.pdf',
            'file_size' => 2048,
            'is_published' => false,
        ]);

        $this->get(route('public-yearbooks.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('public-yearbook')
                ->has('layouts', 1)
                ->where('layouts.0.title', $published->title));
    }

    public function test_guest_can_view_published_layout_files_but_not_private_files()
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $published = $user->yearbookLayouts()->create([
            'title' => 'Published Yearbook',
            'school_year' => 2026,
            'section' => 'Seniors',
            'file_path' => 'yearbook-layouts/published.pdf',
            'original_filename' => 'published.pdf',
            'file_size' => 4,
            'is_published' => true,
        ]);
        $private = $user->yearbookLayouts()->create([
            'title' => 'Private Yearbook',
            'school_year' => 2025,
            'section' => 'Juniors',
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

    public function test_layout_owner_can_change_client_gallery_visibility()
    {
        $user = User::factory()->create();
        $layout = $user->yearbookLayouts()->create([
            'title' => 'Yearbook',
            'school_year' => 2026,
            'section' => 'Seniors',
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
            'section' => 'Seniors',
            'pdf' => UploadedFile::fake()->create('layout.pdf', 300, 'application/pdf'),
            'publish_to_clients' => true,
        ]);

        $response->assertRedirect(route('dashboard'));
        $this->assertDatabaseHas('yearbook_layouts', [
            'user_id' => $user->id,
            'title' => 'The Class of 2026',
            'school_year' => 2026,
            'section' => 'Seniors',
            'is_published' => true,
        ]);

        $layout = YearbookLayout::firstOrFail();
        $this->assertTrue(Storage::disk('local')->exists($layout->file_path));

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
            'section' => 'Cover',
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
            'section' => 'Cover',
            'file_path' => 'yearbook-layouts/remove.pdf',
            'original_filename' => 'remove.pdf',
            'file_size' => 4,
        ]);
        Storage::disk('local')->put($layout->file_path, '%PDF');

        $this->actingAs($user)
            ->delete(route('layouts.destroy', $layout))
            ->assertRedirect(route('dashboard'));

        $this->assertDatabaseMissing('yearbook_layouts', ['id' => $layout->id]);
        $this->assertFalse(Storage::disk('local')->exists('yearbook-layouts/remove.pdf'));
    }

    public function test_users_cannot_delete_another_users_layout()
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $layout = $owner->yearbookLayouts()->create([
            'title' => 'Private layout',
            'school_year' => 2025,
            'section' => 'Cover',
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
