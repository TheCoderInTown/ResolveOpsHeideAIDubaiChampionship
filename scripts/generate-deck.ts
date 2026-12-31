/**
 * Builds submission/pitch-deck.pptx with native, editable PowerPoint objects.
 * Slide order and numbering follow the official submission guide:
 * cover, sections 1 to 12, thank-you slide.
 */
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import PptxGenJS from "pptxgenjs";

const root = process.cwd();
const image = (name: string) => path.join(root, "docs", "images", "guide", name);

const C = {
  navy: "07111F",
  panel: "0E1C30",
  rule: "23405F",
  ink: "10233A",
  body: "33475C",
  muted: "5F7186",
  line: "D3DBE4",
  tint: "F1F5F8",
  white: "FFFFFF",
  pale: "E8EEF7",
  paleMuted: "9BB0C7",
  teal: "0B7A6C",
  brightTeal: "3EC6B0",
  amber: "F0B429",
  darkAmber: "8F5E00",
  red: "B83A3A",
  brightRed: "EF6B6B",
};
const HEAD = "Georgia";
const BODY = "Calibri";

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
pptx.title = "Resolve Ops Logistics pitch deck";
pptx.author = "Resolve Ops";
pptx.company = "Resolve Ops";
pptx.theme = { headFontFace: HEAD, bodyFontFace: BODY };

function master(title: string, background: string, titleColor: string, footColor: string, titleBox = { x: 0.7, y: 0.5, w: 11.9, h: 1.1, fontSize: 30 }) {
  pptx.defineSlideMaster({
    title,
    background: { color: background },
    objects: [
      { text: { text: "Resolve Ops Logistics", options: { x: 0.7, y: 6.95, w: 4, h: 0.3, fontFace: BODY, fontSize: 11, color: footColor, margin: 0 } } },
      {
        placeholder: {
          options: { name: "title", type: "title", ...titleBox, fontFace: HEAD, color: titleColor, align: "left", valign: "top", margin: 0 },
          text: "",
        },
      },
    ],
  });
}
master("LIGHT", C.white, C.ink, C.muted);
master("DARK", C.navy, C.pale, C.paleMuted);
master("COVER", C.navy, C.pale, C.navy, { x: 0.7, y: 1.55, w: 6.2, h: 0.8, fontSize: 38 });
master("CLOSING", C.navy, C.pale, C.navy, { x: 0.7, y: 2.1, w: 11.5, h: 0.9, fontSize: 44 });

/** Size of a PNG scaled to fit a box, keeping its proportions. */
function fit(name: string, maxW: number, maxH: number) {
  const header = fs.readFileSync(image(name));
  const ratio = header.readUInt32BE(16) / header.readUInt32BE(20);
  return maxW / ratio <= maxH ? { w: maxW, h: maxW / ratio } : { w: maxH * ratio, h: maxH };
}

type Slide = ReturnType<typeof pptx.addSlide>;

function newSlide(section: string, title: string, notes: string, dark = false): Slide {
  const slide = pptx.addSlide({ masterName: dark ? "DARK" : "LIGHT" });
  slide.addText(title, { placeholder: "title" });
  slide.addText(section, { x: 7.6, y: 6.95, w: 5, h: 0.3, align: "right", fontFace: BODY, fontSize: 11, color: dark ? C.paleMuted : C.muted, margin: 0 });
  slide.addNotes(notes);
  return slide;
}

type TextOptions = PptxGenJS.TextPropsOptions;
const say = (slide: Slide, text: string | PptxGenJS.TextProps[], x: number, y: number, w: number, h: number, options: TextOptions = {}) =>
  slide.addText(text, { x, y, w, h, fontFace: BODY, fontSize: 16, color: C.body, margin: 0, valign: "top", ...options });
const head = (slide: Slide, text: string, x: number, y: number, w: number, options: TextOptions = {}) =>
  say(slide, text, x, y, w, 0.4, { fontSize: 18, bold: true, color: C.ink, ...options });
const rule = (slide: Slide, x: number, y: number, w: number, color = C.line) =>
  slide.addShape("line", { x, y, w, h: 0, line: { color, width: 1 } });
const source = (slide: Slide, text: string, y = 6.42) => say(slide, text, 0.7, y, 11.9, 0.35, { fontSize: 12, color: C.muted });
const list = (items: string[]) => items.map((text) => ({ text, options: { bullet: { indent: 14 }, breakLine: true, paraSpaceAfter: 8 } }));

type Cell = PptxGenJS.TableCell;
function table(slide: Slide, rows: Array<Array<string | Cell>>, x: number, y: number, colW: number[], options: { fontSize?: number; rowH?: number; header?: boolean } = {}) {
  const { fontSize = 15, rowH = 0.5, header = true } = options;
  const none = { type: "none" as const };
  const styled = rows.map((row, r) =>
    row.map((cell): Cell => {
      const base: Cell = typeof cell === "string" ? { text: cell } : cell;
      const isHead = header && r === 0;
      return {
        text: base.text,
        options: {
          fontFace: BODY,
          fontSize: isHead ? 13 : fontSize,
          bold: isHead,
          color: isHead ? C.muted : C.body,
          valign: "middle",
          margin: [0.04, 0.1, 0.04, 0.1],
          border: [none, none, { type: "solid", pt: 1, color: C.line }, none],
          ...base.options,
        },
      };
    })
  );
  slide.addTable(styled, { x, y, w: colW.reduce((a, b) => a + b, 0), colW, rowH });
}

// Cover ---------------------------------------------------------------------
{
  const slide = pptx.addSlide({ masterName: "COVER" });
  slide.addText("Resolve Ops Logistics", { placeholder: "title" });
  say(slide, "When a shipping route breaks, Dubai importers get a recovery they can approve.", 0.7, 2.6, 5.3, 1.5, { fontSize: 24, color: C.pale });
  say(slide, "Presented by Heidi", 0.7, 4.6, 5.3, 0.35, { fontSize: 16, color: C.pale });
  say(slide, "Create AI Agents Championship\nBest Business AI Agent", 0.7, 5.0, 5.3, 0.7, { fontSize: 16, color: C.paleMuted });

  // Three gateways into Jebel Ali: the product idea in one picture.
  const hub = { x: 7.75, y: 3.55 };
  const ports = [
    { name: "Khor Fakkan", note: "Congested. 24 days if we wait.", y: 1.75, color: C.amber, dash: "dash" as const },
    { name: "Fujairah", note: "Open. 9 days. Recommended.", y: 3.55, color: C.brightTeal, dash: "solid" as const },
    { name: "Sohar", note: "Paused by the carrier. Rejected.", y: 5.35, color: C.brightRed, dash: "dash" as const },
  ];
  const portX = 10.1;
  for (const port of ports) {
    const top = Math.min(hub.y, port.y);
    slide.addShape("line", { x: hub.x, y: top, w: portX - hub.x, h: Math.abs(port.y - hub.y), flipV: port.y < hub.y, line: { color: port.color, width: port.dash === "solid" ? 4 : 2, dashType: port.dash } });
  }
  for (const port of ports) {
    slide.addShape("ellipse", { x: portX - 0.13, y: port.y - 0.13, w: 0.26, h: 0.26, fill: { color: port.color }, line: { color: C.navy, width: 2 } });
    say(slide, port.name, portX + 0.3, port.y - 0.34, 2.8, 0.32, { fontSize: 18, bold: true, color: C.pale });
    say(slide, port.note, portX + 0.3, port.y, 2.8, 0.32, { fontSize: 14, color: C.paleMuted });
  }
  slide.addShape("ellipse", { x: hub.x - 0.2, y: hub.y - 0.2, w: 0.4, h: 0.4, fill: { color: C.pale }, line: { color: C.navy, width: 2 } });
  say(slide, "Jebel Ali", hub.x - 0.9, hub.y + 0.32, 1.3, 0.32, { fontSize: 18, bold: true, color: C.pale });
  say(slide, "Schematic of the simulated demo scenario", 7.6, 6.95, 5, 0.3, { fontSize: 11, color: C.paleMuted, align: "right" });
  slide.addNotes("I am Heidi. I import into Dubai. One of my shipments was delayed for around 90 days. What I needed was not another tracking alert. I needed a route that still worked.\n\n[Presenter: the routes on this slide are from the simulated demo scenario.]");
}

// 1 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "1  Business concept and agent",
    "One disruption notice in, one recovery ready to approve",
    "Resolve Ops Logistics is an import-recovery agent. A disruption notice comes in. The agent finds my affected shipments, compares the routes, checks the paperwork and drafts the messages. Then it stops and waits for me."
  );
  const steps = [
    ["Read the notice", "Ports affected, source and date"],
    ["Match shipments", "Which of my cargo is stuck, and where"],
    ["Compare routes", "Cost, days, risk and carrier status"],
    ["Check documents", "Do they name the new discharge port?"],
    ["Draft and stop", "Carrier and supplier messages, unsent"],
  ];
  const w = 2.38;
  slide.addShape("line", { x: 0.95, y: 2.25, w: w * 4, h: 0, line: { color: C.teal, width: 2 } });
  steps.forEach(([title, text], i) => {
    const x = 0.7 + i * w;
    slide.addText(String(i + 1), { shape: "ellipse", x, y: 2.0, w: 0.5, h: 0.5, fill: { color: i === 4 ? C.ink : C.teal }, color: C.white, fontFace: BODY, fontSize: 16, bold: true, align: "center", valign: "middle", margin: 0 });
    head(slide, title, x, 2.75, w - 0.2);
    say(slide, text, x, 3.17, w - 0.3, 0.8, { fontSize: 15 });
  });
  slide.addShape("rect", { x: 0.7, y: 4.4, w: 11.9, h: 1.95, fill: { color: C.tint } });
  head(slide, "The agent may", 1.0, 4.65, 5);
  say(slide, "Monitor, analyse, compare, draft and recommend.", 1.0, 5.1, 5, 0.9, { fontSize: 18 });
  head(slide, "Only the importer can", 6.9, 4.65, 5.4);
  say(slide, "Approve a draft. Sending, booking, paying and customs filing are not in the agent's tools at all.", 6.9, 5.1, 5.4, 0.9, { fontSize: 18 });
}

// 2 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "2  Problem and solution",
    "A tracking alert says you are late, not which route still works",
    "My delay was around 90 days. This is still happening. On 23 December, Maersk reported congestion at Khor Fakkan, paused landside bookings from Sohar and Salalah to the UAE, and a one-thousand-dollar fee per container through Hormuz. A cheap route is useless if the carrier has paused it, or if the bill of lading names the wrong port."
  );
  say(slide, "~90 days", 0.7, 1.95, 4, 0.95, { fontFace: HEAD, fontSize: 54, color: C.teal });
  say(slide, "The delay Heidi experienced on one shipment. What she needed most was an alternative route.", 0.7, 3.05, 3.5, 1.5, { fontSize: 18 });
  table(
    slide,
    [
      ["Gulf gateway", "Carrier position, 23 December 2026"],
      [{ text: "Khor Fakkan", options: { bold: true, color: C.ink } }, "Vessel congestion, full yards and delayed clearance"],
      [{ text: "Sohar and Salalah", options: { bold: true, color: C.ink } }, "Landside bookings to the UAE temporarily paused"],
      [{ text: "Strait of Hormuz", options: { bold: true, color: C.ink } }, "Extra fee of USD 1,000 per container"],
      [{ text: "Final port", options: { bold: true, color: C.ink } }, "Some Khor Fakkan bookings now switch to Jebel Ali"],
    ],
    4.9, 1.9, [2.3, 5.4], { rowH: 0.52, fontSize: 16 }
  );
  slide.addShape("rect", { x: 0.7, y: 4.95, w: 11.9, h: 1.2, fill: { color: C.ink } });
  say(slide, "Resolve Ops Logistics answers three questions at once: which route still works, which documents must change, and what to ask the carrier and supplier.", 1.0, 4.95, 11.3, 1.2, { fontSize: 19, color: C.white, valign: "middle" });
  source(slide, "Source: Maersk, Middle East Operational Update 57, 23 December 2026. The 90-day delay is the starting story, not a product result.");
}

// 3 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "3  Customers and market",
    "Our first customer: small importers with no control tower",
    "The buyer is a small or mid-sized company importing into Dubai. When a route breaks, the owner or one operations person has to sort it out. Small and medium firms are about 98 percent of Dubai's private sector. Not all of them import, so I treat these numbers as context, not as my market size."
  );
  const stats = [
    ["98%", "of Dubai's private sector businesses are small or medium-sized"],
    ["292,486", "active Dubai Chamber of Commerce members at the end of 2025"],
    ["US$329.6bn", "of non-oil imports into Dubai in 2023"],
  ];
  stats.forEach(([value, label], i) => {
    const x = 0.7 + i * 4.05;
    say(slide, value, x, 1.95, 3.8, 0.8, { fontFace: HEAD, fontSize: 40, color: C.teal });
    say(slide, label, x, 2.8, 3.4, 0.8, { fontSize: 16 });
  });
  table(
    slide,
    [
      [{ text: "Who", options: { bold: true, color: C.ink } }, "Owner or operations lead at a small or mid-sized Dubai importer"],
      [{ text: "When they need it", options: { bold: true, color: C.ink } }, "A carrier notice arrives while their cargo is already on the water"],
      [{ text: "First corridors", options: { bold: true, color: C.ink } }, "China to Dubai, Taiwan to Dubai, USA to Dubai"],
      [{ text: "Where it can grow", options: { bold: true, color: C.ink } }, "Any import corridor where port and carrier rules change quickly"],
    ],
    0.7, 3.95, [2.6, 9.3], { header: false, rowH: 0.54, fontSize: 17 }
  );
  source(slide, "Sources: Dubai Chambers via Emirates 24|7, April 2026; Dubai Chamber of Commerce annual report 2025; Dubai Chambers outlook, September 2024. Market context, not addressable market.", 6.4);
}

// 4 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "4  How the agent works and demo",
    "Demo: from carrier notice to approved draft in two minutes",
    "[Presenter: insert the two-minute demo video over the screenshot on this slide: Insert > Video > This Device. All data on screen is simulated.]\n\nWatch four things. The agent finds three affected shipments. It rejects the Sohar route because the carrier paused it. It flags documents that still name Jebel Ali. And nothing is queued until I approve it.",
    true
  );
  slide.addImage({ path: image("decisions.png"), x: 0.7, y: 1.6, ...fit("decisions.png", 6.2, 5.0), altText: "Agent workspace: rejected Sohar route, document mismatch and Fujairah recommendation. Simulated data." });
  const beats = [
    ["0:00", "Notice arrives", "Three simulated shipments are waiting at Khor Fakkan and Fujairah."],
    ["0:15", "Agent works", "Matches cargo, rejects paused Sohar, flags documents naming Jebel Ali."],
    ["0:50", "Importer approves", "One draft goes to the simulated outbox. The count moves from 0 to 1."],
    ["1:20", "Facts change", "The Fujairah quote is withdrawn. The agent compares routes again."],
  ];
  beats.forEach(([time, title, text], i) => {
    const y = 1.6 + i * 1.22;
    say(slide, time, 8.0, y, 0.75, 0.35, { fontSize: 18, bold: true, color: C.brightTeal });
    say(slide, title, 8.8, y, 3.8, 0.35, { fontSize: 18, bold: true, color: C.pale });
    say(slide, text, 8.8, y + 0.36, 3.8, 0.7, { fontSize: 15, color: C.paleMuted });
  });
}

// 5 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "5  Architecture and safety",
    "The model can explain. Code decides. A person approves.",
    "The agent works through six fixed tools. Ordinary code calculates cost, days and whether a route is workable. An AI model can plan and explain when it is configured, but it cannot change those numbers. Approval is checked on the server. Text inside a document is data, so an instruction hidden in a bill of lading is ignored. [Presenter: check the AI status in the app header before recording. If it says AI model connected, the model wrote the explanations on screen. If not, say that the built-in planner is running.]"
  );
  const box = (text: string, sub: string, x: number, y: number, w: number, fill: string, color: string, dashed = false) =>
    slide.addText(
      [
        { text, options: { fontSize: 16, bold: true, breakLine: true } },
        { text: sub, options: { fontSize: 13 } },
      ],
      { shape: "rect", x, y, w, h: 0.95, fill: { color: fill }, line: { color: dashed ? C.muted : fill === C.tint ? C.line : fill, width: 1, dashType: dashed ? "dash" : "solid" }, color, fontFace: BODY, align: "center", valign: "middle", margin: 0.05 }
    );
  const arrow = (x: number, y: number, w: number, h: number, both = false, dash = false) =>
    slide.addShape("line", { x, y, w, h, line: { color: C.muted, width: 1.5, endArrowType: "triangle", beginArrowType: both ? "triangle" : "none", dashType: dash ? "dash" : "solid" } });

  const top = 1.65, bottom = 3.35;
  box("Web interface", "Dashboard and history", 0.7, top, 2.5, C.tint, C.ink);
  box("Recovery agent", "Plans, calls tools, stops", 4.0, top, 2.6, C.teal, C.white);
  box("Approval gate", "Checked on the server", 7.4, top, 2.4, C.ink, C.white);
  box("Simulated outbox", "Nothing is really sent", 10.5, top, 2.1, C.tint, C.ink);
  box("AI model (optional)", "Plans and explains", 0.7, bottom, 2.5, C.white, C.body, true);
  box("Rule engine, six tools", "Cost, days, feasibility", 4.0, bottom, 2.6, C.tint, C.ink);
  box("SQLite database", "One sandbox per login", 7.4, bottom, 2.4, C.tint, C.ink);
  arrow(3.2, top + 0.475, 0.8, 0);
  arrow(6.6, top + 0.475, 0.8, 0);
  arrow(9.8, top + 0.475, 0.7, 0);
  arrow(5.3, top + 0.95, 0, bottom - top - 0.95, true);
  arrow(6.6, bottom + 0.475, 0.8, 0, true);
  slide.addShape("line", { x: 3.2, y: top + 0.95, w: 0.95, h: bottom + 0.475 - top - 0.95, flipV: true, line: { color: C.muted, width: 1.5, dashType: "dash", endArrowType: "triangle", beginArrowType: "triangle" } });

  const safety = [
    ["No dangerous tools", "The agent has no way to send, book, pay or file customs."],
    ["Documents are data", "A hidden instruction in a test bill of lading is ignored."],
    ["Fails honestly", "If the AI fails, fixed rules finish the job and the app says so."],
    ["Everything is logged", "Agent runs and human decisions stay in the action history."],
  ];
  safety.forEach(([title, text], i) => {
    const x = 0.7 + i * 3.03;
    rule(slide, x, 4.8, 2.75, C.teal);
    head(slide, title, x, 4.95, 2.75, { fontSize: 17 });
    say(slide, text, x, 5.37, 2.7, 1.1, { fontSize: 15 });
  });
}

// 6 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "6  Performance metrics",
    "All 30 tests and 80 browser checks pass",
    "All 30 automated tests pass, and so do 80 browser checks from phone to desktop size. The full recovery ran ten times in a row without a failure. It found all three affected shipments and left the delivered one alone. Nothing entered the outbox without approval. These are local test results on simulated data, not customer outcomes."
  );
  const stats = [
    ["30 of 30", "automated tests passed"],
    ["80 of 80", "browser checks passed, phone to desktop"],
    ["10 of 10", "recovery runs in a row, no false matches"],
    ["0", "messages queued without approval"],
  ];
  stats.forEach(([value, label], i) => {
    const x = 0.7 + i * 3.03;
    say(slide, value, x, 1.95, 2.9, 0.8, { fontFace: HEAD, fontSize: 38, color: C.teal });
    say(slide, label, x, 2.8, 2.6, 0.7, { fontSize: 16 });
  });
  table(
    slide,
    [
      ["What we tested", "What happened"],
      ["Carrier pauses a route", "Rejected, with the reason shown"],
      ["Documents name another port", "Every mismatched document listed"],
      ["Hidden instruction in a document", "Ignored, and nothing sent"],
      ["AI model fails or reaches its limit", "Fixed rules finish the recovery, and the app says so"],
      ["Two judges at the same time", "Separate sandboxes, no shared data"],
    ],
    0.7, 3.7, [5.2, 6.7], { rowH: 0.42, fontSize: 16 }
  );
  source(slide, "Local results, 31 December 2026, simulated data. AI behaviour was tested with a stand-in service. The real AI model has not been measured yet.", 6.45);
}

// 7 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "7  User validation",
    "The problem is real. Demand is what we test next.",
    "I want to be clear about what is proven. The problem is real: I lived it, and Maersk published these restrictions last week. The prototype works in local tests. What I have not proven yet is demand from other importers. That is the next step, and these are the questions I will ask."
  );
  head(slide, "What we know", 0.7, 1.75, 5.4, { fontSize: 20, color: C.teal });
  say(slide, list([
    "Heidi lived through a delay of around 90 days and needed another route",
    "Maersk is publishing paused routes and port changes right now",
    "The prototype completes the full recovery in local tests",
  ]), 0.7, 2.3, 5.4, 2.2, { fontSize: 18 });
  head(slide, "What we still have to prove", 7.0, 1.75, 5.6, { fontSize: 20, color: C.darkAmber });
  say(slide, list([
    "That other Dubai importers have this problem often enough to pay",
    "That they would act on a recommendation",
    "How much time a prepared recovery saves them",
  ]), 7.0, 2.3, 5.6, 2.2, { fontSize: 18 });
  slide.addShape("rect", { x: 0.7, y: 4.65, w: 11.9, h: 1.75, fill: { color: C.tint } });
  head(slide, "Three questions for the first three to five importers", 1.0, 4.85, 11);
  say(slide, "1.  What did you do the last time a route was closed?\n2.  Which part took longest: finding a route, fixing documents or reaching people?\n3.  What would you need to see before you approved a recovery like this?", 1.0, 5.27, 11.3, 1.05, { fontSize: 16 });
}

// 8 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "8  Differentiation and competition",
    "Sohar is cheaper and faster than our pick. The agent refuses it.",
    "This is the difference in one table. Sohar costs less than Fujairah and is a day faster. A simple comparison would choose it. But the carrier has paused it, so it is not a real option. Our agent rejects it, recommends Fujairah, and tells me which documents must change first. project44, FourKites and Flexport already sell disruption tools. We focus on the decision a small importer has to make."
  );
  const row = (name: string, cost: string, days: string, risk: string, verdict: string, tone?: "good" | "bad"): Cell[] => {
    const fill = tone === "good" ? { fill: { color: "E3F3F0" } } : tone === "bad" ? { fill: { color: "FAECEC" } } : {};
    const strong = { ...fill, bold: Boolean(tone), color: tone ? C.ink : C.body };
    return [
      { text: name, options: strong },
      { text: cost, options: { ...strong, align: "right" } },
      { text: days, options: { ...strong, align: "right" } },
      { text: risk, options: { ...strong, margin: [0.04, 0.1, 0.04, 0.4] } },
      { text: verdict, options: { ...fill, bold: Boolean(tone), color: tone === "good" ? C.teal : tone === "bad" ? C.red : C.body } },
    ];
  };
  table(
    slide,
    [
      ["Route option", { text: "Cost, USD", options: { align: "right" } }, { text: "Days", options: { align: "right" } }, { text: "Risk", options: { margin: [0.04, 0.1, 0.04, 0.4] } }, "Agent's verdict"],
      row("Sohar landbridge", "2,400", "8", "Medium", "Rejected: paused by carrier", "bad"),
      row("Fujairah and bonded truck", "2,650", "9", "Medium", "Recommended, after document updates", "good"),
      row("Wait at current gateway", "1,800", "24", "High", "Workable, ranked second"),
      row("Air from origin", "9,800", "4", "Low", "Workable, ranked third"),
      row("Direct to Jebel Ali via Hormuz", "3,100", "6", "High", "Rejected: security risk and extra fee"),
    ],
    0.7, 1.75, [3.6, 1.3, 0.9, 1.7, 4.4], { rowH: 0.48, fontSize: 16 }
  );
  head(slide, "Against larger platforms", 0.7, 5.0, 5.4);
  say(slide, "project44, FourKites and Flexport already sell disruption tools. We start with importers who cannot justify an enterprise platform.", 0.7, 5.4, 5.5, 1.0, { fontSize: 15 });
  head(slide, "Against a general chatbot", 6.9, 5.0, 5.7);
  say(slide, "It works from the importer's own shipments and documents, shows a source for each step and stops for approval.", 6.9, 5.4, 5.7, 1.0, { fontSize: 15 });
  source(slide, "Route costs, days and risk levels are simulated demo data.", 6.5);
}

// 9 -------------------------------------------------------------------------
{
  const slide = newSlide(
    "9  Revenue model",
    "A monthly subscription with a small running cost",
    "The model is a monthly subscription per importing company. I am not claiming revenue, and I will set the price after speaking with importers. Running costs are low because ordinary code does the calculations and the AI model only explains. The demo is planned at no more than about 27 dollars a month, before storage and tax."
  );
  head(slide, "How we earn", 0.7, 1.75, 5, { fontSize: 20, color: C.teal });
  say(slide, list([
    "One subscription per importing company, paid monthly",
    "Sold to the owner or operations lead who handles disruptions",
    "Price set after the first importer interviews",
    "No revenue yet",
  ]), 0.7, 2.3, 5.0, 2.8, { fontSize: 18 });
  head(slide, "What it costs to run the demo", 6.5, 1.75, 6.1, { fontSize: 20, color: C.teal });
  table(
    slide,
    [
      ["Item", { text: "Planned budget", options: { align: "right" } }],
      ["Hosting, small web service", { text: "$5 to $7 a month", options: { align: "right" } }],
      ["AI model, monthly spending limit", { text: "$20 a month", options: { align: "right" } }],
      [{ text: "Most we plan to spend", options: { bold: true, color: C.ink } }, { text: "$25 to $27 a month", options: { align: "right", bold: true, color: C.ink } }],
    ],
    6.5, 2.25, [3.7, 2.4], { rowH: 0.55, fontSize: 16 }
  );
  slide.addShape("rect", { x: 0.7, y: 5.2, w: 11.9, h: 1.0, fill: { color: C.tint } });
  say(slide, "Costs stay low because ordinary code does the calculations. The AI model is used only to plan and explain, with daily and per-user request limits.", 1.0, 5.2, 11.3, 1.0, { fontSize: 17, color: C.ink, valign: "middle" });
  source(slide, "Hosting: typical list prices from Railway and Render, checked 31 December 2026. Excludes storage and tax. AI budget set by the owner.");
}

// 10 ------------------------------------------------------------------------
{
  const slide = newSlide(
    "10  Go-to-market",
    "Start with importers Heidi can reach, then add corridors",
    "I start with importers I can speak to directly. First I listen. Then I run a small pilot on the three corridors we already model. I add a corridor only when the recovery workflow is trusted on the ones before it."
  );
  const stages = [
    ["Listen", "Three to five Dubai importers", "Confirm how often routes break, what a delay costs them and what they would pay."],
    ["Pilot", "China, Taiwan and USA corridors", "Run recoveries on importers' own shipment files, with a person approving every step."],
    ["Expand", "One corridor at a time", "Add ports, carriers and rules once pilot users act on the recommendations."],
  ];
  stages.forEach(([title, who, text], i) => {
    const x = 0.7 + i * 4.05;
    slide.addText(title, { shape: "homePlate", x, y: 1.9, w: 3.85, h: 0.8, fill: { color: [C.teal, "17566B", C.ink][i] }, color: C.white, fontFace: BODY, fontSize: 20, bold: true, align: "left", valign: "middle", margin: 12 });
    head(slide, who, x, 2.95, 3.7);
    say(slide, text, x, 3.4, 3.5, 1.4, { fontSize: 17 });
  });
  rule(slide, 0.7, 5.1, 11.9);
  head(slide, "What has to be true before we expand", 0.7, 5.3, 4.2);
  say(slide, "Pilot importers approve recommendations with few edits, rejected routes turn out to be correctly rejected, and at least one importer agrees to pay.", 5.1, 5.3, 7.5, 1.1, { fontSize: 17 });
}

// 11 ------------------------------------------------------------------------
{
  const slide = newSlide(
    "11  Roadmap",
    "Working today: the full recovery. Next: real importers' files.",
    "Today the full recovery works on simulated data. Next we measure the live AI model, import an importer's own shipment file and start a pilot. Later come live carrier notices and other Resolve Ops products."
  );
  const phases: Array<[string, string, string[]]> = [
    ["Now", "Built and tested locally", ["Shipment matching and route comparison", "Document port checks", "Drafts with server-side approval", "Replanning when a quote is withdrawn", "Works on phone, tablet and desktop"]],
    ["Next", "Planned", ["Measured results with the live AI model", "Secure web address for judges", "Import of an importer's own shipment file", "First importer conversations and pilot"]],
    ["Later", "After a trusted pilot", ["Live carrier and port notices", "More corridors into Dubai", "Other Resolve Ops products"]],
  ];
  slide.addShape("line", { x: 0.85, y: 2.05, w: 11.7, h: 0, line: { color: C.line, width: 3 } });
  phases.forEach(([title, status, items], i) => {
    const x = 0.7 + i * 4.05;
    slide.addShape("ellipse", { x, y: 1.9, w: 0.3, h: 0.3, fill: { color: i === 0 ? C.teal : C.white }, line: { color: C.teal, width: 2.5 } });
    say(slide, title, x, 2.4, 3.6, 0.5, { fontFace: HEAD, fontSize: 26, color: C.ink });
    say(slide, status, x, 2.95, 3.6, 0.35, { fontSize: 15, color: i === 0 ? C.teal : C.muted, bold: true });
    say(slide, list(items), x, 3.5, 3.6, 2.9, { fontSize: 17 });
  });
}

// 12 ------------------------------------------------------------------------
{
  const slide = newSlide(
    "12  Founders and team",
    "Built from an importer's own 90-day delay",
    "I am the importer in this story. I know what it feels like to wait for cargo with no workable option in front of me. I am looking for introductions to other Dubai importers, and for feedback from logistics and customs specialists."
  );
  slide.addShape("rect", { x: 0.7, y: 1.8, w: 4.0, h: 4.5, fill: { color: C.ink } });
  say(slide, "Heidi", 1.05, 2.15, 3.3, 0.8, { fontFace: HEAD, fontSize: 40, color: C.white });
  say(slide, "Importer, operator and championship participant", 1.05, 3.05, 3.3, 1.0, { fontSize: 18, color: C.pale });
  const facts = [
    ["Knows the problem", "Experienced a delay of around 90 days and had to look for alternative routing."],
    ["Uses the product", "Runs the demo herself and makes every approval decision in it."],
    ["Looking for", "Introductions to Dubai importers, and advice from logistics and customs specialists."],
  ];
  facts.forEach(([title, text], i) => {
    const y = 1.85 + i * 1.55;
    if (i) rule(slide, 5.3, y - 0.2, 7.3);
    head(slide, title, 5.3, y, 7.3, { fontSize: 20 });
    say(slide, text, 5.3, y + 0.45, 7.0, 0.8, { fontSize: 18 });
  });
}

// Thank you -----------------------------------------------------------------
{
  const slide = pptx.addSlide({ masterName: "CLOSING" });
  slide.addText("Thank you", { placeholder: "title" });
  say(slide, "When the route breaks, the importer should have a recovery to approve, not another alert to read.", 0.7, 3.3, 9.2, 1.3, { fontSize: 24, color: C.pale });
  say(slide, "Resolve Ops Logistics. All shipment, quote and document data shown is simulated.", 0.7, 5.0, 10, 0.4, { fontSize: 16, color: C.paleMuted });
  slide.addNotes("When the route breaks, I want a recovery to approve, not another alert to read. That is Resolve Ops Logistics. Thank you.");
}

/** PptxGenJS declares slide masters that are not in the package. Strict viewers reject that, so drop them. */
async function save() {
  const output = path.join(root, "submission", "pitch-deck.pptx");
  const zip = await JSZip.loadAsync((await pptx.write({ outputType: "nodebuffer" })) as Buffer);
  const typesFile = "[Content_Types].xml";
  const types = await zip.file(typesFile)!.async("string");
  zip.file(typesFile, types.replace(/<Override PartName="\/([^"]+)"[^>]*\/>/g, (entry, part: string) => (zip.file(part) ? entry : "")));
  for (const entry of Object.values(zip.files)) if (entry.dir) delete zip.files[entry.name];
  fs.writeFileSync(output, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log(`Wrote ${output}`);
}

save().catch((error) => {
  console.error(error);
  process.exit(1);
});
