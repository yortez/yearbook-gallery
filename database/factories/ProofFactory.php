<?php

namespace Database\Factories;

use App\Models\Proof;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Proof>
 */
class ProofFactory extends Factory
{
    protected $model = Proof::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => 'Spring annual',
            'school_year' => 2026,
            'section' => 'Seniors',
            'revision' => 'R1',
            'status' => Proof::STATUS_IN_REVIEW,
            'checked_items' => 0,
            'open_issues' => 0,
            'file_path' => 'proofs/placeholder.pdf',
            'original_filename' => 'placeholder.pdf',
            'file_size' => 1024,
        ];
    }

    /**
     * Indicate that the proof has passed its review checklist.
     */
    public function approved(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => Proof::STATUS_APPROVED,
            'checked_items' => Proof::CHECKLIST_ITEMS,
            'open_issues' => 0,
        ]);
    }
}
