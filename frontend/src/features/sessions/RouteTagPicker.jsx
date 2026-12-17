import React, { useState } from 'react';
import { Tags, X } from 'lucide-react';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Badge } from '../../components/ui/badge.jsx';
import { Popover, PopoverTrigger, PopoverContent } from '../../components/ui/popover.jsx';
import { routeTags } from './climbingLog.js';

export function RouteTagList({ tags = [] }) {
  return (
    tags.length > 0 && (
      <div className="flex flex-wrap gap-1 mt-2">
        {tags.map((tag) => (
          <Badge key={tag} variant="secondary" className="text-xs font-normal">
            {tag}
          </Badge>
        ))}
      </div>
    )
  );
}

export function RouteTagPicker({ tags, onChange, disabled, climbNumber }) {
  const [search, setSearch] = useState('');
  const toggle = (tag) =>
    onChange(tags.includes(tag) ? tags.filter((value) => value !== tag) : [...tags, tag]);
  const filtered = routeTags.filter((tag) =>
    tag.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="space-y-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            aria-label={`Tags for climb ${climbNumber}`}
          >
            <Tags />
            Tags{tags.length > 0 && ` (${tags.length})`}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          onOpenAutoFocus={(event) => event.preventDefault()}
          align="start"
          className="w-80 max-w-[calc(100vw-2rem)] p-3 space-y-2"
        >
          <Input
            aria-label="Search route tags"
            placeholder="Search tags"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div
            role="group"
            aria-label="Route tags"
            className="flex flex-wrap content-start gap-1 max-h-56 overflow-y-auto"
          >
            {filtered.map((tag) => (
              <Button
                key={tag}
                type="button"
                size="sm"
                variant={tags.includes(tag) ? 'default' : 'outline'}
                aria-pressed={tags.includes(tag)}
                disabled={disabled}
                className="h-7 px-2 text-xs"
                onClick={() => toggle(tag)}
              >
                {tag}
              </Button>
            ))}
            {!filtered.length && (
              <p className="text-sm text-muted-foreground py-2">No matching tags.</p>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <Button
              key={tag}
              type="button"
              variant="secondary"
              size="sm"
              className="h-6 px-2 text-xs"
              disabled={disabled}
              aria-label={`Remove ${tag} tag`}
              onClick={() => toggle(tag)}
            >
              {tag}
              <X className="size-3" />
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
