# Changelog

## Unreleased

### Functional

- Form to pick a preset, edit slots (add, remove, reorder) and advanced sizes, with the box size shown in mm and inches.
- Live 3D preview of the box that follows the form, highlights the slot you edit and keeps the last valid box while the input is invalid.
- The box lives in the page link, so you can bookmark or share it; a Copy link button copies it, and unreadable links fall back to the default box with a notice.
- Download STL button (disabled while the input is invalid) with a note that the bottom window needs supports.
- New look: dark stone and amber theme in light and dark, phone layout with a sticky download bar, page title, description and favicon.
- 3D preview now looks from above at the open slots and cut-out, with crisp edge lines, better lighting, a clearly tinted slot while you edit it, and a reset view button.
- Desktop layout makes the 3D preview the hero beside a narrower form; new dark stone and amber look with a scanline masthead, scoreboard-style size readout and numbered slot badges; the phone layout keeps the last content and focused fields clear of the download bar.

- Shared links show a preview image and a large card on social networks and chats.

### Fixed

- Millimetre fields always show a dot and one decimal (10.0, 4.2) whatever the browser language, and accept a comma when typing.
- Boxes without a finger cut-out or bottom window, and windows as tall as the box, now build or are rejected consistently.
- Boxes at exact size limits and names with joined emoji are no longer rejected.
- Downloads no longer get lost in some browsers, the phone footer is no longer hidden under the download bar, Copy link is disabled while the input is invalid, the preview always matches the size readout, a failed preview load shows a retry, and an unreadable link is kept until you edit.

### Internal

- Box geometry and STL export, checked against the Fusion reference models.
- Box schema, shareable link format and game presets.
- Scaffold the SvelteKit app, tooling, docs and shared box types.
