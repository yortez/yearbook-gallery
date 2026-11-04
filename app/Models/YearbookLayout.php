<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $title
 * @property int $school_year
 * @property string $file_path
 * @property string $original_filename
 * @property int $file_size
 * @property bool $is_published
 * @property string $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['user_id', 'title', 'school_year', 'file_path', 'original_filename', 'file_size', 'is_published', 'status'])]
class YearbookLayout extends Model
{
    public const STATUS_IN_REVIEW = 'in_review';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_NEEDS_REVISION = 'needs_revision';

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<YearbookLayoutNote, $this>
     */
    public function notes(): HasMany
    {
        return $this->hasMany(YearbookLayoutNote::class);
    }

    /**
     * @return HasMany<YearbookLayoutRevision, $this>
     */
    public function revisions(): HasMany
    {
        return $this->hasMany(YearbookLayoutRevision::class)->orderByDesc('revision_number');
    }
}
