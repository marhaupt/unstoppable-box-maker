# Changelog

## Unreleased

## 1.1 — 2026-12-08

### Functional

- The Inserts list links to the Dungeon Crawler Carl: Unstoppable expansions insert on MakerWorld.
- Cut-outs resize automatically with the box length and height; switch Auto cut-outs off to set them by hand; boxes down to about 42 mm high and 34 mm long keep their cut-outs.
- New preset for the Dungeon Crawler Carl: Unstoppable class and race cards box.

### Fixed

- A preset's own sizes no longer show as changed in Advanced.

## 1.0 — 2026-12-06

### Functional

- Form to pick a preset, edit slots (add, remove, reorder, optional names) and advanced sizes, with the box size shown in mm and inches.
- Live 3D preview that follows the form, highlights the slot you edit and keeps the last valid box while the input is invalid.
- The box lives in the page link, so you can bookmark or share it; Copy link copies it, and unreadable links fall back to the default box with a notice.
- Download STL button with a note that the bottom window needs supports.
- Dark stone and amber look in light and dark themes, scoreboard-style size readout, phone layout with a sticky download bar.
- On a large window the page is a fixed frame: header, footer, preview and download stay in view and only the slot list scrolls.
- The footer links to the source code on GitHub.
- Advanced shows a short warning, marks values that differ from the defaults with the default and a reset button, and counts them in its header.
- The footer shows the version; click it for the features of each release.
- Shared links show a preview image in social networks and chats.
- The app is now called Unstoppable Box Maker.
- A How to use button in the header opens a short step-by-step guide.
- An Inserts button in the header lists related full inserts, with a link to the Tyrant's End insert on MakerWorld.
- The size readout estimates the PLA weight and filament length of a solid print.
- The footer links sit at the right edge and the GitHub link shows an external-link icon.
- A Bottom cut-out switch in Advanced turns it off for a closed floor; the supports note then disappears.
- The 3D preview labels every slot with its number and name in a column beside the box, joined to the slot by a thin line and never overlapping; a button next to Reset view hides the labels.
- The layout uses the full width of wide screens (1080p up to 4K): a form column of sensible width, the preview filling the rest, readout and download side by side, and larger text on 2K and 4K.
- New look foundation: square controls with an 8 mm chamfer on the primary button, scoreboard and dialogs, a solid focus ring in both themes, 40 px controls and stronger control edges.
- On a desktop window the header is a scoreboard band that shows the box size as its hero; the header buttons keep a dark state while their dialog is open.
- Slot numbers are chamfered tiles, depths are large 24 px values, headings are bigger, and a slot error sits on one line under the row; on phones the slot buttons move to a second line.
- The 3D preview sits on a darker stage floor with 40 px buttons, and from 1280 px wide the readout and the download buttons sit side by side under it; on 1080p and 4K the readout is a single wide strip.
- Download is a chamfered keycap button, 44 px tall; while the form is invalid the scoreboard turns red and says Last valid size, and the reason appears as text next to the buttons.
- Dialogs are chamfered panels with one title style and a darker backdrop.
- The phone bar is a console: the live size next to Download, with Copy link as an icon button.
- The share preview image and the README screenshot show the new look.

### Fixed

- The "Skip to the form" link moves keyboard focus to the form and no longer replaces the box link.
- The 3D view now fits the whole box on any window size, so wide screens no longer cut off its bottom.
- The size readout no longer jumps after a reload: the filament estimate reserves its space and shows a placeholder until the preview is built.
- The share preview image now loads on social networks and chats (absolute image URL).
- The slot number and the move and remove buttons line up with the name and depth fields.
- Millimetre fields always show a dot and one decimal (10.0, 4.2) whatever the browser language, and accept a comma when typing.
- Typing in a field keeps the caret there when a message appears on another field, and messages no longer shift the neighbouring field.
- Boxes without a finger cut-out or bottom window, and windows as tall as the box, now build or are rejected consistently.
- Boxes at exact size limits and names with joined emoji are no longer rejected.
- Downloads no longer get lost in some browsers, the phone footer is no longer hidden under the download bar, Copy link is disabled while the input is invalid, the preview always matches the size readout, a failed preview load shows a retry, and an unreadable link is kept until you edit.
- The 3D slot labels now scale with the rest of the page on 2K and 4K screens.
- On phones and tablets the header wordmark stays on one line; How to use and Inserts move to a second row with their labels.
- A header button no longer turns into a light pill while its dialog is open; keyboard users get a Skip to the form link; the phone browser bar takes the dark header colour; messages appear bottom right, above the phone bar.
- The slot depth value now renders in a loaded Barlow weight at one large size at every width, and its error no longer wraps into three lines.
- Phones show the preview shorter so the Preset field appears on the first screen; the loading text is no longer all caps.
- An invalid form no longer fades the readout to near-invisible or hides the reason in a hover tooltip: the readout keeps full contrast, the buttons are dashed instead of faded and the reason is readable on touch screens.
- The three dialogs now share one title style and corner shape instead of three different ones.
- Footer links are 40 px tall on phones.
- The supports note under the download buttons is no longer hidden by the preset toast; messages now appear bottom left, above the footer.
- A reload in dark mode no longer flashes light while developing, and the browser knows the page supports both themes before its styles load.
- Buttons, dropdowns and other clickable controls show the pointer cursor again.
- The box name field shows an example (e.g. Core + upgrades) instead of the word Optional.
- On phones the supports note sits right under the size readout, with an info icon, instead of far from Download.

### Internal

- Box geometry and STL export, checked against the Fusion reference models.
- Box schema, shareable link format and game presets.
- Security headers and a strict Content-Security-Policy, checked by an e2e test.
- Automated accessibility checks (axe) in light and dark, on phone and desktop; the preview region no longer wraps a focusable canvas in an image role.
- The form validation imports only the valibot adapter, which removes a build warning about an unused server-only validator and shaves about 1 kB (gzip) off the client.
- A README guide and issue and pull request templates for adding games and presets.
- The dev server keeps working while builds, tests and checks run: messages are compiled to real files and `build/` is not watched.
- The accessibility test no longer fails at random: dark-theme hint text on a highlighted slot row had too little contrast, and the scan only passed while the row colour was still fading in.
- Scaffold the SvelteKit app, tooling, docs and shared box types.
- The share image and README screenshot show the new name and header.
- The design review of 2026-12-06 (findings, two directions, implementation plan) is kept in docs/design.
