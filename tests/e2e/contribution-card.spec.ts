import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import raw from "../../src/features/contribution-card/data/screening.json" with { type: "json" };
import { datasetSchema } from "../../src/features/contribution-card/model";

const dataset = datasetSchema.parse(raw);
const [firstJob, cardJob] = dataset.jobs;
const cardApps = dataset.applications.filter((a) => a.jobId === cardJob.id);
const todayApps = dataset.applications.filter((a) => a.jobId === firstJob.id);
const list = (jobId: string) => `/#/app/oferty/${jobId}/aplikacje`;
const AI_OPS = "20000000-0000-4000-8000-000000000004";

async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
}
const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test("recruiter reviews a test offer from Moje oferty → Aplikacje and the facilitator sees results", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await choose(page, "Karolina Wiśniewska");
  await expect(page.getByRole("link", { name: "Przesiew" })).toHaveCount(0);
  await page.getByRole("link", { name: "Moje oferty", exact: true }).click();
  // Every offer has the same two actions: "Zobacz ofertę" and "Aplikacje (n)".
  const offers = page.locator("article.employer-offer");
  for (const offer of await offers.all()) {
    await expect(offer.locator(".employer-offer-actions a")).toHaveText([
      "Zobacz ofertę",
      /Aplikacje \(\d+\)/,
    ]);
  }
  await offers
    .filter({ hasText: cardJob.title })
    .getByRole("link", { name: "Zobacz ofertę" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(cardJob.title);
  await expect(page.getByText(dataset.questions[0], { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "Wróć do ofert" }).click();
  await page
    .locator("article")
    .filter({ hasText: cardJob.title })
    .getByRole("link", { name: /Aplikacje \(10\)/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(cardJob.title);
  await expect(page.getByText("W odpowiedzi jest konkret")).toBeVisible();
  const firstCard = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: /Zobacz szczegóły/ }) })
    .first();
  await expect(firstCard).toContainText("Prezentowany projekt:");
  await expect(firstCard).toContainText("Match Score");
  await expect(firstCard).toContainText("Status aplikacji");

  // Legend dialog is named, closes with Escape and restores focus.
  const legend = page.getByRole("button", { name: "Pytania i kryteria", exact: true });
  await legend.click();
  await expect(page.getByRole("dialog", { name: "Pytania i kryteria" })).toContainText(
    dataset.questions[0],
  );
  await page.keyboard.press("Escape");
  await expect(legend).toBeFocused();

  // "Tylko spełnia" filter, chip removal focuses the results heading.
  await page
    .getByRole("group", { name: /pokaż tylko tych, którzy spełniają/i })
    .getByRole("checkbox", { name: "Sposób sprawdzenia użycia" })
    .click();
  const expected = cardApps.filter((a) => a.evaluations.usage_check.met).length;
  await expect(page.getByRole("heading", { name: `Aplikacje: ${expected} z 10` })).toBeVisible();
  await page
    .getByRole("button", { name: "Usuń filtr: Spełnia: Sposób sprawdzenia użycia" })
    .click();
  await expect(page.getByRole("heading", { name: "Aplikacje: 10 z 10" })).toBeFocused();

  // Coloured, clickable criterion chips open the quote or the interview question.
  const metApp = cardApps.find((a) => a.evaluations.own_action.met)!;
  await page
    .getByRole("button", { name: `Własne działanie: spełnia. Pokaż, co napisał(a) ${metApp.name}` })
    .click();
  await expect(page.getByRole("dialog").locator("mark")).toHaveText(
    metApp.evaluations.own_action.evidence,
  );
  await page.keyboard.press("Escape");
  // No status buttons on the list: the decision lives in details and the comparison table.
  await expect(page.getByRole("group", { name: /^Status: / })).toHaveCount(0);

  // Select everyone → "Porównaj wkład" → set every status in the table.
  await expect(page.getByRole("link", { name: "Porównaj wkład" })).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Zaznacz wszystkich (10)" }).click();
  await page.getByRole("link", { name: "Porównaj wkład" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Porównaj wkład");
  await expect(page.getByRole("columnheader")).toHaveCount(10);
  await expect(page.getByRole("rowheader", { name: "Match Score" })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "O co zapytać na rozmowie" })).toBeVisible();
  const pick = cardApps.find((a) => a.truth.kind === "tech_pick")!;
  for (const a of cardApps) {
    const button = page
      .getByRole("group", { name: `Status: ${a.name}` })
      .getByRole("button", { name: a.id === pick.id ? "Do rozmowy" : "Może" });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Zakończ przegląd" }).click();
  await expect(page.getByText("Przegląd zakończony")).toBeVisible();

  // Details: data first, "Karta projektu" tab before "CV i portfolio".
  await page.getByRole("link", { name: "Wróć do aplikacji" }).click();
  await page.getByRole("link", { name: pick.name, exact: true }).click();
  await expect(page.getByRole("tab", { name: "Karta projektu" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tab", { name: "CV i portfolio" })).toBeVisible();
  await expect(page.getByText(/Match Score/)).toBeVisible();

  // Today's view offer: answer, portfolio and Match Score only.
  await page.goto(`${list(firstJob.id)}/${todayApps[0].id}`);
  await expect(page.getByRole("tab", { name: "Karta projektu" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Portfolio" })).toBeVisible();
  await expect(page.getByText("Ocena AI")).toHaveCount(0);

  // Old links redirect.
  await page.goto(`/#/app/przesiew/${cardJob.id}`);
  await expect(page).toHaveURL(new RegExp(`/app/oferty/${cardJob.id}/aplikacje`));

  // Facilitator results reveal the hidden decision.
  await choose(page, "Prowadzący");
  await page.getByRole("link", { name: "Test karty wkładu", exact: true }).click();
  const results = page.locator("section").filter({ hasText: cardJob.title }).last();
  await expect(results).toContainText("10 z 10");
  await expect(results).toContainText("1 z 3");
});

test("applications board reflows at 390/320px and has no serious accessibility violations", async ({
  page,
}) => {
  await choose(page, "Karolina Wiśniewska");
  await page.goto(list(cardJob.id));
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(list(cardJob.id));
    await expect(page.getByRole("button", { name: "Filtry" })).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    await page.goto(`${list(cardJob.id)}/${cardApps[0].id}`);
    expect(await noOverflow(page)).toBe(true);
    await page.goto(
      `${list(cardJob.id)}/porownanie?ids=${cardApps
        .slice(0, 5)
        .map((a) => a.id)
        .join(",")}`,
    );
    expect(await noOverflow(page)).toBe(true);
  }
});

test("old saves gain offer questions; candidate project → answers → facilitator label → recruiter board", async ({
  page,
}) => {
  await choose(page, "Marek Nowak");
  await page.evaluate(() => {
    const key = "doroboty.prototype.v1";
    const s = JSON.parse(localStorage.getItem(key)!);
    for (const j of s.jobs) delete j.screening;
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.goto("/#/aplikuj/ai-operations-specialist");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Pytania pracodawcy" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Nagranie głosowe: pytanie 1/ })).toHaveCount(1);

  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-operations-specialist");
  await page.getByRole("button", { name: "Wyślij aplikację" }).click();
  await expect(page.getByText("Wybierz projekt, który pracodawca ma ocenić.")).toBeVisible();
  await page.getByRole("radio").first().check();
  const evidence = "Sama sprawdzałam w rejestrze: 160 z 200 zgłoszeń przeszło z podpowiedzią.";
  await page.getByLabel(/1\. Skąd wiesz/).fill(`${evidence} Reszta była ręczna.`);
  await page
    .getByLabel(/2\. Który krok/)
    .fill("Zmieniłam krok przypisywania, przed 4 min, po 1,5.");
  await page
    .getByRole("textbox", { name: "Dlaczego pasujesz do tej roli?" })
    .fill("Prowadziłam podobną zmianę.");
  await page.getByRole("checkbox", { name: "Zatwierdzam treść i przesłanie aplikacji" }).check();
  await page.getByRole("button", { name: "Wyślij aplikację" }).click();
  await expect(page).toHaveURL(/aplikacje\?wyslano=1/);

  await choose(page, "Prowadzący");
  await page.goto("/#/app/case/karta-wkladu");
  await page.getByRole("link", { name: "Oceń: Anna Kowalska" }).click();
  // Each criterion is its own region named by its heading; the page section contains all of them.
  await page
    .getByRole("region", { name: "Sposób sprawdzenia użycia", exact: true })
    .getByRole("button", { name: "Spełnia", exact: true })
    .click();

  await choose(page, "Karolina Wiśniewska");
  await page.goto(list(AI_OPS));
  await page
    .getByRole("button", {
      name: /Sposób sprawdzenia użycia: spełnia\. Pokaż, co napisał\(a\) Anna/,
    })
    .click();
  await expect(page.getByRole("dialog").locator("mark")).toHaveText(evidence);
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Anna Kowalska", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Karta projektu" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});
