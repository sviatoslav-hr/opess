# Opess (Opening for Chess)

An application for learning and practicing chess opening.
[Start learning](https://sviatoslav-hr.github.io/opess/)

## Installing Opess

On Android, use **Install app** or **Add to Home screen** in the browser menu.
On iPhone or iPad, open Opess in Safari, tap **Share → Add to Home Screen**,
and enable **Open as Web App** if shown.

Open Opess online once to cache the board and openings for offline practice.
Updates take effect after you close all Opess tabs and app windows and reopen it.

## Board controls

Drag a piece to its destination, or click the piece and then the destination square.
Board moves are pointer-only. Keyboard move entry is not supported.

## Developing

Install dependencies

```bash
pnpm instal
```

Start dev server

```bash
pnpm dev

# or start the server and open the app in a new browser tab
pnpm dev -- --open
```

### Checking responsive layouts

Before committing UI changes, check the affected views in a browser at desktop,
phone, and tablet sizes. Try these viewport sizes in CSS pixels:

- Desktop: 1600 × 800
- Phone: 390 × 836, 320 × 568, and 844 × 390
- Tablet: 800 × 1280 and 1280 × 800

On the board, start a new game, play enough moves to scroll the history, then
undo and redo moves. Trigger an alert and clear it. At each size, check that
the board stays in place, the active move remains visible, and the controls
fit without scrolling the page.

## Building

To create a production version of the app:

```bas
pnpm build
```

You can also preview the production build:

```bas
pnpm preview
```

Visit `/opess/` on the preview server to test installation and offline use.
The development server runs at `/` without the production service worker.
