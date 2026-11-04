<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $yearbook_layout_id
 * @property int $revision_number
 * @property string $file_path
 * @property string $original_filename
 * @property int $file_size
 * @property int|null $uploaded_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['yearbook_layout_id', 'revision_number', 'file_path', 'original_filename', 'file_size', 'uploaded_by'])]
class YearbookLayoutRevision extends Model
{
    /**
     * @return BelongsTo<YearbookLayout, $this>
     */
    public function layout(): BelongsTo
    {
        return $this->belongsTo(YearbookLayout::class, 'yearbook_layout_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * @return HasMany<YearbookLayoutNote, $this>
     */
    public function addressedNotes(): HasMany
    {
        return $this->hasMany(YearbookLayoutNote::class, 'addressed_in_revision_id');
    }
}
