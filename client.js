window.__ModuleLoader__.load({
  id: '@local/window-drag-zones',
  factory(require) {
    /** One stylesheet per Client module revision, tagged like the shell's own CSS. */
    const STYLE_ID = '@local/window-drag-zones/window-drag.css';

    /**
     * The Windows desktop window is frameless (`titleBarStyle: 'hidden'`), so a
     * region moves the window only where CSS declares `-webkit-app-region: drag`.
     *
     * DSH ≥44 note: the layout plugin paints the 40px caption strip as
     * `frame::before` with `drag`, but a pseudo-element is never a hit-test
     * target. With dock panels and the Windows menu host now above the frame,
     * the pointer hits the frame's own box (region `none`) and that declaration
     * never applies — the whole strip went dead. The fix here is a real,
     * hit-testable caption element this plugin mounts and owns:
     *
     *   - fixed to the top, as tall as `--dsh-windows-titlebar-height`;
     *   - `z-index: 1050` — above page content, below the menu host (1100) and
     *     the native titleBarOverlay caption buttons;
     *   - `-webkit-app-region: drag` on the element itself;
     *   - a clip-path notch over the sidebar toggle button and the native menu
     *     host (x 0–146) so their clicks fall through.
     *
     * `[data-window-drag]` (conversation header, sidebar logo row, dockkit tab
     * strip) and the composer gutters (`:has(> [data-composer-dock])`) keep
     * their drag declarations for macOS parity and the footer strip.
     *
     * Nothing spanning `conversation.input.dock` may become a drag surface:
     * plugins render scrollable panels there (the quoted-source bubbles of
     * `@michengai/dsh-btw` are a sibling of that input box). A drag region above
     * them swallows wheel scrolling, text selection and clicks.
     */
    const CSS = `
html[data-windows-titlebar] [data-dragz-caption] {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--dsh-windows-titlebar-height, 40px);
  z-index: 1050;
  -webkit-app-region: drag;
  /* Notch out the sidebar toggle button and the native menu host (x 0–146)
     so their clicks fall through. The caption grip starts right of the
     menus — everything from x 146 to the right caption buttons is draggable. */
  clip-path: polygon(146px 0, 100% 0, 100% 100%, 146px 100%);
}

html[data-windows-titlebar] [data-window-drag],
html[data-windows-titlebar] :has(> [data-composer-dock]) {
  -webkit-app-region: drag;
}

/* Opt-outs: the shell's own [data-window-drag-recall] marker, plus the panels
   third-party composer plugins draw (btw renders scrollable quote panels). */
html[data-windows-titlebar] [data-window-drag-recall],
html[data-windows-titlebar] [class*="btw-"],
html[data-windows-titlebar] [class*="btw-"] * {
  -webkit-app-region: no-drag;
}

html[data-windows-titlebar] :is(
  button, a, input, select, textarea, summary,
  [contenteditable="true"], [tabindex],
  [data-composer-card], [data-composer-input], [data-composer-stat],
  [role="button"], [role="link"], [role="tab"], [role="menuitem"],
  [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"],
  [role="checkbox"], [role="radio"], [role="switch"], [role="slider"],
  [role="combobox"], [role="textbox"], [role="menu"], [role="listbox"],
  [role="dialog"], [role="alertdialog"], [role="tooltip"]
) {
  -webkit-app-region: no-drag;
}
`;

    return {
      apply(ctx) {
        ctx.effect(() => {
          if (typeof document === 'undefined') return () => {};
          const selector = `style[data-plugin-css=${JSON.stringify(STYLE_ID)}]`;

          // A reloaded module revision must replace the stylesheet left by the
          // previous generation instead of silently keeping stale rules.
          for (const stale of document.querySelectorAll(selector)) stale.remove();

          const tag = document.createElement('style');
          tag.dataset.plugin = '@local/window-drag-zones';
          tag.dataset.pluginCss = STYLE_ID;
          tag.textContent = CSS;
          document.head.appendChild(tag);

          return () => {
            tag.remove();
          };
        }, 'window-drag-zones: drag surfaces');

        // The hit-testable caption strip: a pseudo-element is not a pointer
        // target, so the shell's `frame::before` drag region is dead under DSH
        // ≥44 once dock panels sit above the frame. This real element carries
        // the drag declaration instead.
        ctx.effect(() => {
          if (typeof document === 'undefined') return () => {};
          const caption = document.createElement('div');
          caption.setAttribute('data-dragz-caption', '');
          caption.setAttribute('aria-hidden', 'true');
          document.body.appendChild(caption);
          return () => {
            caption.remove();
          };
        }, 'window-drag-zones: caption strip element');
      },
    };
  },
});
