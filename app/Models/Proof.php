<?php

namespace App\Models;

use Database\Factories\ProofFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $title
 * @property int $school_year
 * @property string $section
 * @property string|null $revision
 * @property string $status
 * @property int $checked_items
 * @property int $open_issues
 * @property string $file_path
 * @property string $original_filename
 * @property int $file_size
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['user_id', 'title', 'school_year', 'section', 'revision', 'status', 'checked_items', 'open_issues', 'file_path', 'original_filename', 'file_size'])]
class Proof extends Model
{
    /** @use HasFactory<ProofFactory> */
    use HasFactory;

    /**
     * Every proof in the library is reviewed against the same checklist.
     */
    public const CHECKLIST_ITEMS = 24;

    public const STATUS_APPROVED = 'approved';

    public const STATUS_IN_REVIEW = 'in_review';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'school_year' => 'integer',
            'checked_items' => 'integer',
            'open_issues' => 'integer',
            'file_size' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isApproved(): bool
    {
        return $this->status === self::STATUS_APPROVED;
    }
}
