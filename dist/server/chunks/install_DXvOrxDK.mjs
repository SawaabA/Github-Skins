import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { t as themes } from './themes_CzLcFuWI.mjs';

const prerender = false;
const run = promisify(execFile);
const allowedThemes = new Set(themes.map((theme) => theme.id));
const allowedMedia = /* @__PURE__ */ new Map([
  ["image/png", ".png"],
  ["image/jpeg", ".jpg"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"]
]);
const maxMediaBytes = 12 * 1024 * 1024;
const POST = async ({ request }) => {
  try {
    const data = await request.formData();
    const theme = String(data.get("theme") ?? "");
    const opacity = Number(data.get("opacity") ?? 48);
    const blur = Number(data.get("blur") ?? 0);
    const position = String(data.get("position") ?? "center");
    const fit = String(data.get("fit") ?? "cover");
    const media = data.get("media");
    if (!allowedThemes.has(theme)) {
      return Response.json({ ok: false, message: "That theme is not available." }, { status: 400 });
    }
    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 100 || !Number.isFinite(blur) || blur < 0 || blur > 24) {
      return Response.json({ ok: false, message: "The media controls are outside their supported range." }, { status: 400 });
    }
    if (!["left", "center", "right"].includes(position) || !["cover", "contain"].includes(fit)) {
      return Response.json({ ok: false, message: "The media placement is not supported." }, { status: 400 });
    }
    const args = [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      path.join(process.cwd(), "GitHubSkin.ps1"),
      "-Action",
      "Install",
      "-Theme",
      theme,
      "-MediaOpacity",
      String(opacity),
      "-MediaBlur",
      String(blur),
      "-MediaPosition",
      position,
      "-MediaFit",
      fit,
      "-Force"
    ];
    if (media instanceof File && media.size > 0) {
      const extension = allowedMedia.get(media.type);
      if (!extension || media.size > maxMediaBytes) {
        return Response.json({ ok: false, message: "Use a PNG, JPEG, WebP, or GIF no larger than 12 MB." }, { status: 400 });
      }
      const runtimeDir = path.join(process.cwd(), ".runtime");
      await mkdir(runtimeDir, { recursive: true });
      const mediaPath = path.join(runtimeDir, `user-media${extension}`);
      await writeFile(mediaPath, Buffer.from(await media.arrayBuffer()));
      args.push("-MediaPath", mediaPath);
    }
    const result = await run("powershell.exe", args, { cwd: process.cwd(), windowsHide: true, timeout: 3e4 });
    return Response.json({ ok: true, message: result.stdout.trim() || "Theme installed. Restart GitHub Desktop." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The theme could not be installed.";
    return Response.json({ ok: false, message }, { status: 500 });
  }
};

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  POST,
  prerender
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
