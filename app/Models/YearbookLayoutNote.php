<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $yearbook_layout_id
 * @property string|null $client_name
 * @property string $note
 * @property Carbon|null $addressed_at
 * @property int|null $addressed_in_revision_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['yearbook_layout_id', 'client_name', 'note', 'addressed_at'])]
class YearbookLayoutNote extends Model
{
    /**
     * @return BelongsTo<YearbookLayout, $this>
     */
    public function layout(): BelongsTo
    {
        return $this->belongsTo(YearbookLayout::class, 'yearbook_layout_id');
    }

    /**
     * @return BelongsTo<YearbookLayoutRevision, $this>
     */
    public function addressingRevision(): BelongsTo
    {
        return $this->belongsTo(YearbookLayoutRevision::class, 'addressed_in_revision_id');
    }
}
