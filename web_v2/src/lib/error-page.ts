import { getDict, HTML_LANG, localeFromPath, localePath } from "./i18n";

/**
 * Página de erro para quando nem o app conseguiu abrir. Por isso é HTML puro: não
 * usa o CSS nem as fontes do site, e repete aqui as cores de `styles.css`.
 */
export function renderErrorPage(pathname = "/"): string {
  const locale = localeFromPath(pathname);
  const t = getDict(locale).status;
  return `<!doctype html>
<html lang="${HTML_LANG[locale]}">
  <head>
    <meta charset="utf-8" />
    <title>${t.failed.title} — Grifo</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root { --paper: oklch(0.98 0.006 75); --surface: oklch(1 0 0); --ink: oklch(0.2 0.012 55); --muted: oklch(0.46 0.02 40); --crimson: oklch(0.47 0.18 21); --border: oklch(0.9 0.008 60); }
      * { box-sizing: border-box; }
      body { font: 1.0625rem/1.5 Inter, system-ui, -apple-system, sans-serif; background: var(--paper); color: var(--ink); display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.25rem; }
      main { width: 100%; max-width: 42rem; padding: clamp(2rem, 8vw, 3.5rem); background: var(--surface); border: 1px solid var(--border); border-radius: 1.25rem; box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1); }
      .mark { display: inline-block; padding: 0 0.25em; background: var(--crimson); color: var(--paper); font-weight: 700; font-size: 1.125rem; }
      h1 { font-size: clamp(1.75rem, 6vw, 2.75rem); font-weight: 900; line-height: 1.05; letter-spacing: -0.03em; margin: 2rem 0 0; }
      p { color: var(--muted); margin: 1.25rem 0 2rem; }
      .actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
      a, button { padding: 0.8rem 1.5rem; border-radius: 1rem; font: inherit; font-weight: 600; cursor: pointer; text-decoration: none; border: 2px solid var(--ink); background: var(--surface); color: var(--ink); }
      button { border-color: var(--crimson); background: var(--crimson); color: var(--paper); }
      :focus-visible { outline: 2px solid var(--crimson); outline-offset: 2px; }
    </style>
  </head>
  <body>
    <main>
      <span class="mark">Grifo</span>
      <h1>${t.failed.title}</h1>
      <p>${t.failed.desc}</p>
      <div class="actions">
        <button type="button" onclick="location.reload()">${t.retry}</button>
        <a href="${localePath(locale, "/")}">${t.home}</a>
      </div>
    </main>
  </body>
</html>`;
}
