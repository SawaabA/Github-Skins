import { c as createComponent } from './astro-component_BG1VbW0p.mjs';
import 'piccolore';
import { i as createRenderInstruction, j as renderHead, f as addAttribute, r as renderTemplate } from './server_Bs7V7AQL.mjs';
import 'clsx';
import { t as themes } from './themes_TAdbEk4G.mjs';

async function renderScript(result, id) {
  const inlined = result.inlinedScripts.get(id);
  let content = "";
  if (inlined != null) {
    if (inlined) {
      content = `<script type="module">${inlined}</script>`;
    }
  } else {
    const resolved = await result.resolve(id);
    content = `<script type="module" src="${result.userAssetsBase ? (result.base === "/" ? "" : result.base) + result.userAssetsBase : ""}${resolved}"></script>`;
  }
  return createRenderInstruction({ type: "script", id, content });
}

const $$Index = createComponent(async ($$result, $$props, $$slots) => {
  return renderTemplate`<html lang="en"> <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><meta name="description" content="Preview and install custom visual skins for GitHub Desktop."><title>GitHub Desktop Skin Studio</title>${renderHead()}</head> <body> <a class="skip-link" href="#studio">Skip to theme studio</a> <header class="topbar"> <a class="brand" href="/" aria-label="Skin Studio home"> <span class="brand-mark" aria-hidden="true"></span> <span>Skin Studio</span> </a> <p>GitHub Desktop 3.7.0</p> <span class="connection" role="status">Ready on this computer</span> </header> <main class="studio" id="studio"> <aside class="theme-rail" aria-labelledby="themes-title"> <div class="rail-heading"> <h1 id="themes-title">Theme library</h1> <p>Pick a preset or build your own system.</p> </div> <div class="theme-list" role="radiogroup" aria-label="Available skins"> ${themes.map((theme, index) => renderTemplate`<button class="theme-choice" type="button" role="radio"${addAttribute(index === 0 ? "true" : "false", "aria-checked")}${addAttribute(theme.id, "data-theme-choice")}${addAttribute(theme.name, "data-theme-name")}${addAttribute(theme.description, "data-theme-description")}> <span class="theme-swatch"${addAttribute(theme.id, "data-swatch")} aria-hidden="true"> <i></i><i></i><i></i> </span> <span class="theme-copy"> <strong>${theme.name}</strong> </span> </button>`)} </div> </aside> <section class="stage-column" aria-labelledby="preview-title"> <div class="stage-heading"> <div> <h2 id="preview-title">Ember Bloom</h2> <p id="preview-description">Smoked glass over a mineral-orange image layer.</p> </div> <button class="icon-button" type="button" data-fullscreen aria-label="Expand preview"> <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"> <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path> </svg> </button> </div> <div class="desktop-preview" data-preview data-theme="ember-bloom"> <div class="preview-media" data-preview-media aria-hidden="true"></div> <div class="preview-scrim" aria-hidden="true"></div> <div class="app-menu"> <span class="octocat" aria-hidden="true">GH</span> <span>File</span><span>Edit</span><span>View</span><span>Repository</span><span>Branch</span><span>Help</span> </div> <div class="app-toolbar"> <div class="toolbar-cell"> <small>Current repository</small> <strong>Github-Skins</strong> </div> <div class="toolbar-cell"> <small>Current branch</small> <strong>main</strong> </div> <div class="toolbar-cell fetch-cell"> <strong>Fetch origin</strong> <small>Last fetched 1 minute ago</small> </div> </div> <div class="app-body"> <aside class="changes-pane"> <div class="tabs"><strong>Changes</strong><span>History</span></div> <div class="filter-row"><button type="button" aria-label="Filter changed files">Filter</button></div> <p class="files-count">0 changed files</p> <div class="commit-fields"> <div>Summary (required)</div> <div class="description-field">Description</div> <button type="button" disabled>Commit to main</button> </div> </aside> <section class="empty-workspace"> <div class="empty-copy"> <h3>No local changes</h3> <p>There are no uncommitted changes in this repository.</p> </div> <div class="quick-actions"> <div><span><strong>Open this repository</strong><small>Select your editor in Options</small></span><button type="button">Open in editor</button></div> <div><span><strong>View repository files</strong><small>Inspect the working directory</small></span><button type="button">Show in Explorer</button></div> <div><span><strong>Open the GitHub page</strong><small>Continue in your browser</small></span><button type="button">View on GitHub</button></div> </div> <div class="preview-companion" aria-hidden="true"></div> </section> </div> </div> </section> <aside class="inspector" aria-labelledby="inspector-title"> <div class="inspector-heading"> <h2 id="inspector-title">Companion dock</h2> <p>Add, order, and scale up to three images or GIFs.</p> </div> <form data-install-form> <label class="file-drop" for="media-file" data-file-drop> <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"> <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14v5h14v-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path> </svg> <span><strong>Add 1–3 companions</strong><small>PNG, JPEG, WebP or GIF, up to 12 MB each</small></span> <input class="visually-hidden" id="media-file" name="media" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple> </label> <ol class="companion-order" data-companion-order hidden aria-label="Companion display order"></ol> <fieldset class="theme-creator" data-theme-creator hidden> <legend>Theme creator</legend> <p>Custom Lab controls the full surface system, typography, corners, and background gradient.</p> <div class="color-controls"> <label>Surface <input type="color" name="customSurface" value="#243244" data-custom-surface></label> <label>Accent <input type="color" name="customAccent" value="#71d6ff" data-custom-accent></label> <label>Text <input type="color" name="customText" value="#f2fbff" data-custom-text></label> <label>Gradient start <input type="color" name="gradientStart" value="#111827" data-gradient-start></label> <label>Gradient end <input type="color" name="gradientEnd" value="#253b55" data-gradient-end></label> </div> <div class="creator-selects"> <label>Glass
<select name="customGlass" data-custom-glass> <option value="soft">Soft</option><option value="medium" selected>Medium</option><option value="strong">Strong</option> </select> </label> <label>Corners
<select name="customCorners" data-custom-corners> <option value="square">Square</option><option value="soft">Soft</option><option value="round" selected>Round</option><option value="bubble">Bubble</option> </select> </label> <label>Font
<select name="customFont" data-custom-font> <option value="system" selected>System</option><option value="rounded">Rounded</option><option value="serif">Editorial serif</option><option value="mono">Mono</option> </select> </label> <label>Gradient
<select name="gradientDirection" data-gradient-direction> <option value="down">Top to bottom</option><option value="diagonal" selected>Diagonal</option><option value="across">Left to right</option><option value="radial">Radial glow</option> </select> </label> </div> </fieldset> <button class="install-button" type="submit" data-install-button>Apply to GitHub Desktop</button> <p class="form-status" data-form-status role="status">GitHub Desktop must restart after installation.</p> </form> </aside> </main> ${renderScript($$result, "C:/Users/Sawaa/Documents/Github Skins/src/pages/index.astro?astro&type=script&index=0&lang.ts")} </body> </html>`;
}, "C:/Users/Sawaa/Documents/Github Skins/src/pages/index.astro", void 0);

const $$file = "C:/Users/Sawaa/Documents/Github Skins/src/pages/index.astro";
const $$url = "";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  default: $$Index,
  file: $$file,
  url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
