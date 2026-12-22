import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { content } from "../src/content";

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
const home = (language: "en" | "it") => (language === "it" ? "/it/" : "/");

async function open(page: Page, language: "en" | "it", index = 0) {
  await page.goto(home(language));
  const ring = page.locator(".story-ring").nth(index);
  // The viewer attaches on hydration: wait until the ring announces its story.
  await expect(ring).toHaveAttribute("aria-haspopup", "dialog");
  await ring.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  return { ring, dialog };
}

/** The card's box once the opening animation is over: the same for several frames in a row, however slow the machine. */
async function restingBox(page: Page) {
  await page.waitForFunction(() => {
    const state = window as unknown as { lastBox?: string; still?: number };
    const { x, y, width, height } = document.querySelector(".story-stage")!.getBoundingClientRect();
    const box = [x, y, width, height].join();
    state.still = box === state.lastBox ? (state.still ?? 0) + 1 : 0;
    state.lastBox = box;
    return state.still >= 10;
  });
  return (await page.locator(".story-stage").boundingBox())!;
}

for (const language of ["en", "it"] as const) {
  const { items, labels } = content[language].sideProjects;

  test.describe(language, () => {
    test("rings render and are plain links without JavaScript", async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(home(language));
      const rings = page.locator(".story-ring");
      await expect(rings).toHaveCount(items.length);
      for (const [index, item] of items.entries()) {
        const ring = rings.nth(index);
        await expect(ring).toHaveAttribute("href", item.pageUrl);
        await expect(ring).toHaveAccessibleName(`${item.name}. ${item.summary}`);
        await expect(ring).toBeVisible();
        expect((await ring.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await expect(page.getByRole("heading", { name: content[language].sideProjects.heading })).toBeVisible();
      await context.close();
    });

    test("the section sits between the hero and the experience", async ({ page }) => {
      await page.goto(home(language));
      const order = await page.evaluate(() => [...document.querySelectorAll("main > section")].map(section => section.id || section.className.split(" ")[0]));
      expect(order.slice(0, 3)).toEqual(["hero", "side-projects", "experience"]);
    });

    test("a click opens the dialog; next and previous move through the slides; Escape closes and returns focus", async ({ page }) => {
      const { ring, dialog } = await open(page, language);
      const item = items[0];
      await expect(dialog).toHaveAttribute("aria-modal", "true");
      await expect(dialog).toHaveAccessibleName(fill(labels.storyLabel, { name: item.name }));
      const live = page.locator(".story-viewer [aria-live]");
      await expect(live).toHaveText(fill(labels.slideOf, { name: item.name, current: 1, total: item.slides.length }));
      expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");

      // Tap: right two thirds goes on, left third goes back. The card has to finish opening before it is measured.
      const box = await restingBox(page);
      await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.5);
      await expect(live).toHaveText(fill(labels.slideOf, { name: item.name, current: 2, total: item.slides.length }));
      await page.mouse.click(box.x + box.width * 0.1, box.y + box.height * 0.5);
      await expect(live).toHaveText(fill(labels.slideOf, { name: item.name, current: 1, total: item.slides.length }));
      // Keyboard.
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await expect(live).toHaveText(fill(labels.slideOf, { name: item.name, current: 3, total: item.slides.length }));
      await page.keyboard.press("ArrowLeft");
      await expect(live).toHaveText(fill(labels.slideOf, { name: item.name, current: 2, total: item.slides.length }));

      // Focus stays inside the dialog.
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press("Tab");
        expect(await page.evaluate(() => !!document.activeElement?.closest(".story-viewer"))).toBe(true);
      }
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(ring).toBeFocused();
      expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
      await expect(ring).toHaveAttribute("data-seen", "true");
      await page.reload();
      await expect(page.locator(".story-ring").first()).toHaveAttribute("data-seen", "true");
    });

    test("projects: Shift+Arrow and the side buttons switch project", async ({ page }) => {
      test.skip(items.length < 2, "needs two projects");
      const { dialog } = await open(page, language, 0);
      const live = page.locator(".story-viewer [aria-live]");
      await page.keyboard.press("Shift+ArrowRight");
      await expect(live).toHaveText(fill(labels.slideOf, { name: items[1].name, current: 1, total: items[1].slides.length }));
      await page.keyboard.press("PageUp");
      await expect(live).toHaveText(fill(labels.slideOf, { name: items[0].name, current: 1, total: items[0].slides.length }));
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole("button", { name: labels.nextProject }).click();
      await expect(live).toHaveText(fill(labels.slideOf, { name: items[1].name, current: 1, total: items[1].slides.length }, ));
      await expect(dialog).toBeVisible();
      // Close from project 2: focus goes back to its ring.
      await page.getByRole("button", { name: labels.close }).first().click();
      await expect(dialog).toBeHidden();
      await expect(page.locator(".story-ring").nth(1)).toBeFocused();
    });

    test("the home links straight to each project page, without opening a story", async ({ page }) => {
      await page.goto(home(language));
      const links = page.locator(".story-item").getByRole("link", { name: labels.cta });
      await expect(links).toHaveCount(items.length);
      for (const [index, item] of items.entries()) await expect(links.nth(index)).toHaveAttribute("href", item.pageUrl);
      await links.first().click();
      await expect(page).toHaveURL(new RegExp(`${items[0].pageUrl}$`));
    });

    test("a click outside the story closes it, at any height and on both sides", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      for (const [x, y] of [[60, 450], [1380, 120], [720, 8]]) {
        const { ring, dialog } = await open(page, language);
        await page.waitForTimeout(350); // the card has finished opening
        await page.mouse.click(x, y);
        await expect(dialog).toBeHidden();
        await expect(ring).toBeFocused();
      }
    });

    test("the ring turns in colour until its story is opened, then stays grey", async ({ page }) => {
      const look = () => page.locator(".story-ring-disc").first().evaluate(disc => {
        const style = getComputedStyle(disc, "::before");
        return { opacity: style.opacity, animation: style.animationName };
      });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(home(language));
      expect(await look()).toEqual({ opacity: "1", animation: "story-ring-turn" });
      await open(page, language);
      await page.keyboard.press("Escape");
      await expect.poll(look).toEqual({ opacity: "0", animation: "none" });
      await page.reload();
      await expect.poll(look).toEqual({ opacity: "0", animation: "none" });
      await page.emulateMedia({ reducedMotion: "reduce" });
      expect((await look()).animation).toBe("none");
    });

    test("Escape leaves no outline after a mouse click, and keeps it after a keyboard open", async ({ page }) => {
      const outline = () => page.locator(".story-ring").first().evaluate(ring => getComputedStyle(ring).outlineStyle);
      await page.goto(home(language));
      const { ring } = await open(page, language);
      await page.keyboard.press("Escape");
      await expect(ring).toBeFocused();
      expect(await outline()).toBe("none");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(ring).toBeFocused();
      expect(await outline()).toBe("solid");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(ring).toBeFocused();
      expect(await outline()).toBe("solid");
    });

    test("a double click on the ring leaves the story open", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(home(language));
      const ring = page.locator(".story-ring").first();
      await expect(ring).toHaveAttribute("aria-haspopup", "dialog");
      await ring.dblclick();
      await page.waitForTimeout(700);
      await expect(page.getByRole("dialog")).toBeVisible();
    });

    test("card and arrows stay put when the project changes", async ({ page }) => {
      test.skip(items.length < 2, "needs two projects");
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, language);
      await page.waitForTimeout(500);
      const places = () => page.evaluate(() => [".story-card", ".story-nav.is-prev", ".story-nav.is-next"].map(selector => Math.round(document.querySelector(selector)!.getBoundingClientRect().x)));
      const before = await places();
      for (const item of items.slice(1)) {
        await page.getByRole("button", { name: labels.nextProject }).click();
        await expect(page.locator(".story-viewer [aria-live]")).toContainText(item.name);
        expect(await places()).toEqual(before);
      }
      // At the last project the next arrow is off: a click does nothing.
      await expect(page.getByRole("button", { name: labels.nextProject })).toHaveAttribute("aria-disabled", "true");
      await page.getByRole("button", { name: labels.nextProject }).click({ force: true });
      await expect(page.getByRole("dialog")).toBeVisible();
    });

    test("every slide links to the project page; the last one adds the live site", async ({ page }) => {
      for (const [index, item] of items.entries()) {
        await page.goto(home(language));
        await expect(page.locator(".story-ring").nth(index)).toHaveAttribute("aria-haspopup", "dialog");
        await page.locator(".story-ring").nth(index).click();
        await expect(page.getByRole("dialog")).toBeFocused();
        const cta = page.getByRole("dialog").getByRole("link", { name: labels.cta });
        for (let i = 0; i < item.slides.length; i++) {
          if (i) await page.keyboard.press("ArrowRight");
          await expect(cta).toBeInViewport({ ratio: 1 });
          await expect(cta).toHaveAttribute("href", item.pageUrl);
        }
        const live = page.getByRole("link", { name: labels.liveCta });
        if (item.liveUrl) {
          await expect(live).toHaveAttribute("href", item.liveUrl);
          await expect(live).toHaveAttribute("target", "_blank");
        } else await expect(live).toHaveCount(0);
        await page.keyboard.press("Escape");
      }
    });

    test("pausing holds the progress bar", async ({ page }) => {
      await open(page, language);
      const fillAnimation = () => page.evaluate(() => document.querySelector(".story-face[data-current=true] .story-bar-fill")!.getAnimations()[0]?.playState);
      await expect.poll(fillAnimation).toBe("running");
      await page.getByRole("button", { name: labels.pause }).click();
      await expect.poll(fillAnimation).toBe("paused");
      await page.keyboard.press("Escape"); // Esc still closes while paused
      await expect(page.getByRole("dialog")).toBeHidden();
    });

    test("no new accessibility violations with the viewer open", async ({ page }) => {
      for (const size of [{ width: 375, height: 700 }, { width: 1440, height: 900 }]) {
        await page.setViewportSize(size);
        await open(page, language);
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(500); // contrast is read once the card is fully opaque
        const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        expect(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
        await page.keyboard.press("Escape");
      }
    });
  });
}

test("reduced motion: no auto-advance, no pause control, no cube", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { items, labels } = content.en.sideProjects;
  await open(page, "en");
  await expect(page.getByRole("button", { name: labels.pause })).toHaveCount(0);
  expect(await page.evaluate(() => document.querySelector(".story-face[data-current=true] .story-bar-fill")!.getAnimations().length)).toBe(0);
  await page.waitForTimeout(5600);
  await expect(page.locator(".story-viewer [aria-live]")).toHaveText(fill(labels.slideOf, { name: items[0].name, current: 1, total: items[0].slides.length }));
  // Manual navigation still works, and a project change is a cross-fade, not a rotation.
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".story-viewer [aria-live]")).toContainText("2");
  if (items.length > 1) {
    await page.keyboard.press("Shift+ArrowRight");
    expect(await page.evaluate(() => getComputedStyle(document.querySelector(".story-cube")!).transform)).not.toContain("matrix3d(0");
    await expect(page.locator(".story-viewer [aria-live]")).toContainText(items[1].name);
  }
});

test("auto-advance moves to the next slide on its own", async ({ page }) => {
  const { items, labels } = content.en.sideProjects;
  await open(page, "en");
  await expect(page.locator(".story-viewer [aria-live]")).toHaveText(fill(labels.slideOf, { name: items[0].name, current: 2, total: items[0].slides.length }), { timeout: 12_000 });
});

test("swipe down closes the viewer", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  const { dialog } = await open(page, "en");
  const box = (await page.locator(".story-stage").boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 3;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 120, { steps: 6 });
  // The card follows the finger one to one.
  expect(await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".story-card")!).transform).m42)).toBeCloseTo(120, 0);
  await page.mouse.move(x, y + 300, { steps: 6 });
  await page.mouse.up();
  await expect(dialog).toBeHidden();
});

test("a ring keeps its link for modified clicks", async ({ page }) => {
  await page.goto("/");
  const ring = page.locator(".story-ring").first();
  await expect(ring).toHaveAttribute("aria-haspopup", "dialog");
  const popup = page.context().waitForEvent("page");
  await ring.click({ modifiers: ["ControlOrMeta"] });
  const newPage = await popup;
  expect(newPage.url()).toContain(content.en.sideProjects.items[0].pageUrl);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
