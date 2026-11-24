import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { t as themes } from './themes_TAdbEk4G.mjs';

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
    const sizes = [1, 2, 3].map((index) => Number(data.get(`size${index}`) ?? 170));
    const positions = [1, 2, 3].map((index) => ({
      x: Number(data.get(`x${index}`) ?? [8, 50, 92][index - 1]),
      y: Number(data.get(`y${index}`) ?? 88)
    }));
    const mediaFiles = data.getAll("media").filter((item) => item instanceof File && item.size > 0).slice(0, 3);
    const surface = String(data.get("customSurface") ?? "#243244");
    const accent = String(data.get("customAccent") ?? "#71d6ff");
    const text = String(data.get("customText") ?? "#f2fbff");
    const gradientStart = String(data.get("gradientStart") ?? "#111827");
    const gradientEnd = String(data.get("gradientEnd") ?? "#253b55");
    const gradientDirection = String(data.get("gradientDirection") ?? "diagonal");
    const glass = String(data.get("customGlass") ?? "medium");
    const corners = String(data.get("customCorners") ?? "round");
    const font = String(data.get("customFont") ?? "system");
    if (!allowedThemes.has(theme)) {
      return Response.json({ ok: false, message: "That theme is not available." }, { status: 400 });
    }
    if (sizes.some((size) => !Number.isFinite(size) || size < 80 || size > 320) || positions.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100)) {
      return Response.json({ ok: false, message: "The media controls are outside their supported range." }, { status: 400 });
    }
    if (![surface, accent, text, gradientStart, gradientEnd].every((color) => /^#[0-9a-f]{6}$/i.test(color)) || !["soft", "medium", "strong"].includes(glass) || !["square", "soft", "round", "bubble"].includes(corners) || !["system", "rounded", "serif", "mono"].includes(font) || !["down", "diagonal", "across", "radial"].includes(gradientDirection)) {
      return Response.json({ ok: false, message: "The custom theme settings are not valid." }, { status: 400 });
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
      "-MediaSize1",
      String(sizes[0]),
      "-MediaSize2",
      String(sizes[1]),
      "-MediaSize3",
      String(sizes[2]),
      "-MediaX1",
      String(positions[0].x),
      "-MediaY1",
      String(positions[0].y),
      "-MediaX2",
      String(positions[1].x),
      "-MediaY2",
      String(positions[1].y),
      "-MediaX3",
      String(positions[2].x),
      "-MediaY3",
      String(positions[2].y),
      "-CustomCanvas",
      gradientStart,
      "-CustomSurface",
      surface,
      "-CustomAccent",
      accent,
      "-CustomText",
      text,
      "-GradientStart",
      gradientStart,
      "-GradientEnd",
      gradientEnd,
      "-GradientDirection",
      gradientDirection,
      "-CustomGlass",
      glass,
      "-CustomCorners",
      corners,
      "-CustomFont",
      font,
      "-Force"
    ];
    const runtimeDir = path.join(process.cwd(), ".runtime");
    await mkdir(runtimeDir, { recursive: true });
    for (const [index, media] of mediaFiles.entries()) {
      const extension = allowedMedia.get(media.type);
      if (!extension || media.size > maxMediaBytes) {
        return Response.json({ ok: false, message: "Use a PNG, JPEG, WebP, or GIF no larger than 12 MB." }, { status: 400 });
      }
      const mediaPath = path.join(runtimeDir, `user-media-${index + 1}${extension}`);
      await writeFile(mediaPath, Buffer.from(await media.arrayBuffer()));
      args.push(`-MediaPath${index + 1}`, mediaPath);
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
