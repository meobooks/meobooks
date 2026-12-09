# Story Library — Search & Deferred Filters

## Current UI
- Remove the Story Library introduction card.
- Replace it with a search input.
- Search by Vietnamese title, Japanese title, or series slug.
- Keep the existing story cards, cover images, JLPT labels, reading progress, and navigation.
- Do not show genre or level filter controls on the main Story Library screen.

## Deferred: Separate Filter Panel
- Reintroduce filters in a separate UI branch, opened through a dedicated Filter control.
- Do not place genre chips permanently above the story grid.
- Only activate genre filtering when `story_series.genre` is populated with normalized, reliable values.
- Reuse `src/data/story-meta.js` as the genre and level configuration if appropriate.
- Support combining search, genre, and JLPT level filters.
- Include an empty state when no stories match.

## Constraints
- Do not hardcode fictional genres onto story records.
- Do not change Supabase schema or story content for this UI task.
- Preserve story detail navigation and reading progress.
