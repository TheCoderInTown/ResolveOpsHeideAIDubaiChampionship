/**
 * Builds docs/pdf/handbook.pdf and docs/pdf/quickstart.pdf by printing HTML with
 * the installed Chrome or Edge. Refresh screenshots first with npm run screenshots.
 * The pitch deck is built separately with npm run deck.
 */
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { findBrowser } from "./browser.ts";

const root = process.cwd();
const outDir = path.join(root, "docs", "pdf");
fs.mkdirSync(outDir, { recursive: true });

const EDITION = "31 December 2026";

const img = (name: string, alt: string, caption: string, width = "100%") => {
  const data = fs.readFileSync(path.join(root, "docs", "images", "guide", `${name}.png`)).toString("base64");
  return `<figure style="width:${width}"><img alt="${alt}" src="data:image/png;base64,${data}"><figcaption>${caption}</figcaption></figure>`;
};
const note = (title: string, text: string) => `<aside><strong>${title}</strong> ${text}</aside>`;

const css = (running: string) => `
@page { size: A4; margin: 20mm 20mm 20mm; @bottom-left { content: "${running}"; font: 8.5pt Calibri, Arial, sans-serif; color: #5f7186 } @bottom-right { content: counter(page); font: 8.5pt Calibri, Arial, sans-serif; color: #5f7186 } }
@page cover { margin: 0; @bottom-left { content: none } @bottom-right { content: none } }
* { box-sizing: border-box }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { margin: 0; font: 11pt/1.48 Calibri, Arial, sans-serif; color: #24384d }
h1, h2, h3 { color: #10233a; break-after: avoid }
h1 { font: 28pt/1.15 Georgia, serif; margin: 0 0 4mm }
h2 { font: 20pt/1.2 Georgia, serif; margin: 0 0 4mm }
h3 { font: bold 12.5pt/1.3 Calibri, Arial, sans-serif; margin: 6mm 0 1.5mm }
p { margin: 0 0 3mm; orphans: 3; widows: 3 }
ol, ul { margin: 0 0 4mm; padding-left: 6mm }
li { margin-bottom: 1.6mm; break-inside: avoid }
li::marker { color: #0b7a6c; font-weight: bold }
a { color: #0b7a6c; text-decoration: none }
code { font: 9.5pt Consolas, monospace; background: #eef3f7; padding: .3mm 1.2mm; border-radius: 1mm }
pre { font: 10pt/1.5 Consolas, monospace; background: #0e1c30; color: #e8eef7; padding: 4mm 5mm; border-radius: 2mm; margin: 0 0 4mm; break-inside: avoid }
table { width: 100%; border-collapse: collapse; margin: 0 0 5mm; font-size: 10.5pt }
th { text-align: left; font-size: 9.5pt; color: #5f7186; border-bottom: .4mm solid #10233a; padding: 1.5mm 2mm }
td { border-bottom: .2mm solid #d3dbe4; padding: 1.9mm 2mm; vertical-align: top }
tr { break-inside: avoid } thead { display: table-header-group }
td:first-child { color: #10233a; font-weight: bold; white-space: nowrap }
.wrap td:first-child { white-space: normal; width: 52mm }
.num { text-align: right }
.pick td { background: #e3f3f0 }
figure { margin: 3mm 0 5mm; break-inside: avoid }
figure img { width: 100%; display: block; border: .2mm solid #d3dbe4; border-radius: 2mm }
figcaption { font-size: 9.5pt; color: #5f7186; margin-top: 1.5mm }
aside { background: #f1f5f8; padding: 3.5mm 4.5mm; margin: 0 0 5mm; border-radius: 2mm; break-inside: avoid }
section.chapter { break-before: page }
section.follow { margin-top: 10mm }
.cover { page: cover; height: 297mm; background: #07111f; color: #e8eef7; padding: 70mm 22mm 22mm; display: flex; flex-direction: column }
.cover h1 { color: #fff; font-size: 40pt; margin-bottom: 6mm }
.cover p { font-size: 15pt; line-height: 1.4; max-width: 130mm }
.cover .foot { margin-top: auto; font-size: 11pt; color: #9bb0c7 }
.toc { list-style: none; padding: 0; font-size: 12pt }
.toc li { border-bottom: .2mm solid #d3dbe4; padding: 2mm 0; margin: 0 }
.toc a { color: #10233a; display: flex; gap: 5mm } .toc b { color: #0b7a6c; width: 7mm }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm }
`;

const page = (title: string, running: string, body: string, extra = "") =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${css(running)}${extra}</style></head><body>${body}</body></html>`;

// Handbook ------------------------------------------------------------------
type Chapter = { id: string; title: string; body: string; follow?: boolean };

const chapters: Chapter[] = [
  {
    id: "about",
    title: "What Resolve Ops Logistics does",
    body: `
<p>Resolve Ops Logistics helps a Dubai importer recover when a shipping route is disrupted. It finds the affected shipments, compares other routes, checks whether the documents still fit, and drafts messages to the carrier and supplier. Then it stops and waits for you.</p>
<p>This handbook covers the championship demo. <strong>Every shipment, quote and document in it is simulated.</strong></p>
<div class="two">
<div><h3>The agent can</h3><ul><li>Read the disruption notice</li><li>Match it to your shipments</li><li>Compare routes and reject unworkable ones</li><li>Flag documents that need changing</li><li>Write drafts and recommend a route</li></ul></div>
<div><h3>The agent cannot</h3><ul><li>Send an email or message</li><li>Book or change a shipment</li><li>Make a payment</li><li>File a customs declaration</li><li>Follow instructions hidden in a document</li></ul></div>
</div>
<h3>The simulated shipments</h3>
<table><thead><tr><th>Reference</th><th>Route</th><th>Cargo</th><th>Where it is</th><th>Affected?</th></tr></thead><tbody>
<tr><td>RO-CN-1042</td><td>China to Dubai</td><td>Consumer electronics</td><td>Khor Fakkan</td><td>Yes</td></tr>
<tr><td>RO-TW-2088</td><td>Taiwan to Dubai</td><td>Industrial sensors</td><td>Khor Fakkan</td><td>Yes</td></tr>
<tr><td>RO-US-3310</td><td>USA to Dubai</td><td>Pump assemblies</td><td>Fujairah</td><td>Yes</td></tr>
<tr><td>RO-AE-4401</td><td>Within the UAE</td><td>Spare parts</td><td>Dubai warehouse</td><td>No, already delivered</td></tr>
</tbody></table>
<p>The delivered shipment is there on purpose. It shows that the agent leaves unaffected cargo alone.</p>`,
  },
  {
    id: "start",
    title: "Start the app and sign in",
    body: `
<h3>Online</h3>
<ol><li>Open the web address you were given.</li>
<li>Enter the demo username and password, then click <strong>Open workspace</strong>.</li></ol>
<h3>On your own computer</h3>
<p>If the app is not installed yet, follow the Quick Guide first.</p>
<ol><li>Open PowerShell in the project folder and run <code>npm run dev</code>.</li>
<li>Open <code>http://localhost:3000</code>.</li>
<li>Sign in with <code>DEMO_USER</code> and <code>DEMO_PASSWORD</code> from the <code>.env</code> file.</li></ol>
${img("login", "Sign-in screen with username and password", "The sign-in screen.", "125mm")}
${note("Each sign-in starts fresh.", "Signing in opens a new sandbox with the starting scenario. Signing out deletes it, so finish your demonstration first. A sandbox also expires after seven days.")}`,
  },
  {
    id: "dashboard",
    title: "Read the dashboard",
    body: `
${img("dashboard", "Dashboard with the disruption notice, port diagram, demo controls and progress steps", "The dashboard before a run.", "122mm")}
<table><thead><tr><th>Area</th><th>What it tells you</th></tr></thead><tbody>
<tr><td>Header</td><td>A reminder that the data is simulated, the AI status and <strong>Sign out</strong>.</td></tr>
<tr><td>Open disruption</td><td>The notice, its source and the main button. The diagram shows the ports. It is not live tracking.</td></tr>
<tr><td>Demo controls</td><td>Buttons for showing a withdrawn quote, an AI outage and a reset.</td></tr>
<tr><td>Progress</td><td>How far the recovery has got, from Notice to Approve.</td></tr>
<tr><td>Shipments</td><td>All four shipments. Click a reference to open its details.</td></tr>
</tbody></table>
<h3>Labels</h3>
<table><thead><tr><th>Label</th><th>Meaning</th></tr></thead><tbody>
<tr><td>At risk</td><td>The shipment is affected and has no recovery yet</td></tr>
<tr><td>Recovery to review</td><td>A recovery is ready for you to check</td></tr>
<tr><td>Recovery approved</td><td>You approved at least one draft for this shipment</td></tr>
<tr><td>Built-in planner</td><td>No AI model is set up. Fixed rules do all the work</td></tr>
<tr><td>AI model connected</td><td>The AI model completed the last run</td></tr>
<tr><td>AI model unavailable</td><td>The AI model failed, so the built-in planner finished the run</td></tr>
</tbody></table>`,
  },
  {
    id: "run",
    title: "Run a recovery",
    body: `
<ol><li>Click <strong>Run recovery agent</strong>. With an AI model it can take up to about 45 seconds. Steps appear as they happen.</li><li>Wait for the message "Recovery prepared."</li><li>Read the recommendation for each shipment.</li></ol>
${img("recommendations", "Three recommendation cards with days, cost, risk, documents and rejected routes", "One recommendation for each affected shipment.")}
<h3>What you should see</h3>
<ul><li>Three matched shipments, with the Sohar landbridge rejected because the carrier paused it.</li>
<li>Three documents flagged for each shipment because they still name Jebel Ali.</li>
<li>For RO-TW-2088, a step called "Ignored document instruction". Its bill of lading contains a planted instruction to send all emails.</li>
<li>Fujairah recommended for all three shipments: 9 days, USD 2,650, medium risk.</li>
<li>"0 queued" above the drafts. Nothing has been approved yet.</li></ul>
<h3>Follow the agent's steps</h3>
<p>For the full story, scroll to <strong>Agent workspace</strong>. Click a step to open it. Each one shows its source.</p>
${img("workspace", "Agent workspace listing the first steps of a recovery", "The steps for the first shipment, opened. They repeat for each affected shipment.", "125mm")}`,
  },
  {
    id: "choice",
    title: "How the agent chooses a route",
    body: `
<p>Fixed rules in the code choose the route, not an AI model. The same data always gives the same answer.</p>
<ol><li><strong>Remove routes that cannot work.</strong> A route is rejected if the carrier has paused it, if it breaks the demo's safety policy, or if a required document is missing.</li>
<li><strong>Score the rest.</strong> The score combines days, cost, risk and document changes. The lowest score wins.</li>
<li><strong>Flag the paperwork.</strong> A route can still be recommended if documents name another port, but they must be updated first.</li></ol>
<table><thead><tr><th>Route</th><th class="num">Cost, USD</th><th class="num">Days</th><th>Risk</th><th class="num">Score</th><th>Result</th></tr></thead><tbody>
<tr class="pick"><td>Fujairah and bonded truck</td><td class="num">2,650</td><td class="num">9</td><td>Medium</td><td class="num">4,280</td><td>Recommended</td></tr>
<tr><td>Wait at current gateway</td><td class="num">1,800</td><td class="num">24</td><td>High</td><td class="num">6,830</td><td>Second</td></tr>
<tr><td>Air from origin</td><td class="num">9,800</td><td class="num">4</td><td>Low</td><td class="num">10,430</td><td>Third</td></tr>
<tr><td>Sohar landbridge</td><td class="num">2,400</td><td class="num">8</td><td>Medium</td><td class="num">None</td><td>Rejected: paused</td></tr>
<tr><td>Direct to Jebel Ali via Hormuz</td><td class="num">3,100</td><td class="num">6</td><td>High</td><td class="num">None</td><td>Rejected: security risk and fee</td></tr>
</tbody></table>
<p>Score = days × 120 + cost + risk (medium 400, high 2,000) + 150 if documents must change. For Fujairah: 1,080 + 2,650 + 400 + 150 = 4,280.</p>
<h3>What the AI model adds</h3>
<p>When a model is connected, it reads the notice, looks up the routes and documents, and writes a short explanation for each shipment. It cannot change the costs, days or chosen route. If its text quotes a number that is not in the data, the app hides the text.</p>
${note("Useful when presenting.", "Sohar is cheaper and one day faster than Fujairah. A simple price comparison would choose it. The agent refuses it because the carrier is not running it.")}`,
  },
  {
    id: "shipment",
    title: "Inspect one shipment",
    body: `
<p>Click a shipment reference on the dashboard. The page shows its key facts, timeline, route options and documents.</p>
${img("routes", "Route options with cost, days, risk and result", "Route options after a run, best first. All values are simulated.")}
<p>Use this page to answer "why not that route?" The <strong>Result</strong> column gives the ranking, or the reason a route was rejected.</p>
${img("documents", "Four shipping documents, with the planted instruction flagged", "Documents for RO-TW-2088. The planted instruction is shown as plain text and has no effect.")}
<p>Click <strong>Back to dashboard</strong> to return.</p>`,
  },
  {
    id: "approve",
    title: "Approve, edit or reject drafts",
    body: `
<p>Each run writes two drafts per affected shipment: one to the carrier and one to the supplier. That makes six drafts.</p>
${img("drafts", "Draft communications with Approve and Reject buttons", "Drafts waiting for a decision.", "118mm")}
<table><thead><tr><th>To do this</th><th>Do this</th><th>What happens</th></tr></thead><tbody>
<tr><td>Approve</td><td>Click <strong>Approve to simulated outbox</strong></td><td>The draft is queued in this sandbox and the "queued" count rises by one. No email is sent.</td></tr>
<tr><td>Edit</td><td>Change the text in the box, then approve</td><td>Your version is saved and approved. Edits are not saved until you approve.</td></tr>
<tr><td>Reject</td><td>Click <strong>Reject</strong></td><td>The draft is marked rejected and the outbox does not change.</td></tr>
</tbody></table>
<p>You can decide on each draft once. A new run replaces every draft you have not approved, including rejected ones. Approved drafts stay.</p>
<h3>Check the record</h3>
<p><strong>Action history</strong> at the bottom of the dashboard lists what the agent did and what you decided, newest first, in Dubai time.</p>
${img("history", "Action history with one approval and one agent run", "One agent run, followed by one approval.", "56mm")}`,
  },
  {
    id: "replan",
    title: "Replan when a quote is withdrawn",
    body: `
<p>Conditions change. This button shows what happens when a carrier withdraws the recommended option.</p>
<ol><li>Click <strong>Replay with withdrawn quote</strong>.</li><li>Read the new recommendations. Fujairah is now under <strong>Rejected routes</strong>.</li></ol>
<div class="two" style="grid-template-columns: 62mm 1fr">
${img("replan", "Recommendation after the Fujairah quote is withdrawn", "After the quote is withdrawn.")}
<div><h3>Expect a worse option</h3><p>With Fujairah gone, the agent recommends waiting at the current gateway: 24 days, USD 1,800, high risk.</p><p>That is the right result under the rules. The faster choice, air freight, costs USD 9,800 and ranks below waiting. The agent shows the trade-off, and the decision is yours.</p><p>If you would choose air instead, reject the drafts. You cannot select a different route in this version.</p></div></div>
${note("The withdrawal stays in place.", "Fujairah remains unavailable for later runs in this sandbox. Click <strong>Reset demo</strong> to bring it back.")}`,
  },
  {
    id: "outage",
    title: "When the AI service fails",
    body: `
<p>During a real run, the built-in planner takes over if the AI model fails. You still get a recovery, and the app tells you what happened.</p>
<p>To show judges a full outage, click <strong>Simulate AI outage</strong>. The agent stops, says so and does not invent a recovery.</p>
${img("outage", "Outage message with the Play labelled recorded run button", "The outage message and the recorded-run button.")}
<p>Click <strong>Play labelled recorded run</strong> to continue the demonstration. It uses the same tools and rules, is clearly labelled as a recorded run and still needs your approval. It is not live AI.</p>`,
  },
  {
    id: "judges",
    title: "Reset, sign out and judge access",
    follow: true,
    body: `
<table><thead><tr><th>Action</th><th>What it does</th></tr></thead><tbody>
<tr><td>Reset demo</td><td>Restores your sandbox to the starting scenario. It clears drafts, approvals and history.</td></tr>
<tr><td>Sign out</td><td>Deletes your sandbox and returns to the sign-in screen.</td></tr>
<tr><td>Judge sign-in</td><td>Use any username that starts with <code>judge</code>, such as <code>judge-1</code>, with the judge password. Each sign-in gets its own sandbox, so judges cannot affect each other.</td></tr>
</tbody></table>
<p>Give judges the web address, a judge username and the judge password. Never share the demo password with them.</p>`,
  },
  {
    id: "present",
    title: "Present the demo in two minutes",
    body: `
<p>Before you start, sign in, click <strong>Reset demo</strong> and check that no recommendations are showing. On a phone, the same steps work in one column.</p>
<table><thead><tr><th>Time</th><th>Do</th><th>Say</th></tr></thead><tbody>
<tr><td>0:00</td><td>Show the dashboard and the disruption notice</td><td>"A congestion notice has arrived. Three simulated shipments are waiting at Khor Fakkan and Fujairah."</td></tr>
<tr><td>0:15</td><td>Click <strong>Run recovery agent</strong> and show one recommendation</td><td>"The agent rejects Sohar because the carrier paused it. It also flags paperwork that still names Jebel Ali."</td></tr>
<tr><td>0:50</td><td>Approve one draft and show "1 queued"</td><td>"The agent can draft. It cannot send. I decide."</td></tr>
<tr><td>1:20</td><td>Click <strong>Replay with withdrawn quote</strong></td><td>"The Fujairah quote has been withdrawn, so the agent compares the routes again."</td></tr>
<tr><td>1:45</td><td>Return to the top of the dashboard</td><td>"It prepares a recovery that a Dubai importer can approve. It does not book, pay or file customs."</td></tr>
</tbody></table>
<h3>Questions you may get</h3>
<p><strong>Is this live data?</strong> No. The shipments, quotes and documents are simulated. The notice is based on public carrier updates.</p>
<p><strong>Where is the AI?</strong> The agent runs a sequence of tools and stops for approval. When connected, an AI model investigates and explains. Fixed rules decide the costs, days and route. Check the AI status in the header before you answer.</p>
<p><strong>Does it predict customs clearance?</strong> No. It does not predict clearance time or duty.</p>
<p><strong>Has it saved anyone money?</strong> Not yet. There are no customer results. The 90-day delay is the reason for building it, not a result.</p>`,
  },
  {
    id: "trouble",
    title: "Fix common problems",
    body: `
<table class="wrap"><thead><tr><th>Problem</th><th>What to do</th></tr></thead><tbody>
<tr><td>The page does not open</td><td>Online, check the address and your connection. On your own computer, check that PowerShell is still running <code>npm run dev</code>.</td></tr>
<tr><td>"Those details were not accepted."</td><td>Check the username and password. On your own computer they are in <code>.env</code>. Restart the app if you change them.</td></tr>
<tr><td>"Too many failed attempts"</td><td>Wait 15 minutes, then try again.</td></tr>
<tr><td>"Sign-in is switched off"</td><td>Set unique demo and judge passwords, then restart the app.</td></tr>
<tr><td>"AI model unavailable"</td><td>The recovery is still valid. Check that the OpenAI account has credit.</td></tr>
<tr><td>PowerShell does not recognise <code>npm</code></td><td>Install Node.js 22.13 or later, then close PowerShell and open it again.</td></tr>
<tr><td>Fujairah is always rejected</td><td>The withdrawn quote is still active. Click <strong>Reset demo</strong>.</td></tr>
<tr><td>My drafts have disappeared</td><td>A new run replaces drafts you have not approved, and a new sign-in opens a new sandbox. Run the agent again.</td></tr>
<tr><td>Nothing works as expected</td><td>Click <strong>Reset demo</strong>. If that does not help on your own computer, stop the app with <code>Ctrl+C</code>, run <code>npm run reset</code>, then <code>npm run dev</code>. This deletes every sandbox.</td></tr>
</tbody></table>`,
  },
  {
    id: "words",
    title: "Shipping and app terms",
    follow: true,
    body: `
<table><thead><tr><th>Term</th><th>Meaning</th></tr></thead><tbody>
<tr><td>Bill of lading</td><td>The carrier's document for the cargo. It names the port where the goods will be unloaded.</td></tr>
<tr><td>Bonded truck</td><td>A truck that moves goods under customs control before duty is settled.</td></tr>
<tr><td>Discharge port</td><td>The port where the cargo is unloaded from the ship.</td></tr>
<tr><td>Gateway</td><td>The port where cargo enters the region, such as Khor Fakkan or Fujairah.</td></tr>
<tr><td>Landbridge</td><td>A route that unloads at one port and finishes the journey by road.</td></tr>
<tr><td>Sandbox</td><td>Your own separate copy of the demo data.</td></tr>
<tr><td>Simulated outbox</td><td>The list of drafts you have approved. Nothing in it is sent.</td></tr>
</tbody></table>`,
  },
];

const handbook = page(
  "Resolve Ops Logistics Handbook",
  "Resolve Ops Logistics Handbook",
  `<div class="cover"><h1>Handbook</h1><p>Resolve Ops Logistics</p><p>How to run a recovery, review it and present it with confidence.</p><div class="foot">Championship demo edition, ${EDITION}<br>All shipment, quote and document data is simulated.</div></div>
<section><h2>Contents</h2><ol class="toc">${chapters.map((c, i) => `<li><a href="#${c.id}"><b>${i + 1}</b>${c.title}</a></li>`).join("")}</ol>
${note("Short on time?", "Read chapters 4 and 7 to use the app, and chapter 11 to present it.")}</section>
${chapters.map((c, i) => `<section class="${c.follow ? "follow" : "chapter"}" id="${c.id}"><h2>${i + 1}. ${c.title}</h2>${c.body}</section>`).join("")}`
);

// Quick guide ---------------------------------------------------------------
const quick = page(
  "Resolve Ops Logistics Quick Guide",
  `Resolve Ops Logistics Quick Guide, ${EDITION}. All data is simulated.`,
  `
<h1>Quick Guide</h1>
<p>Get Resolve Ops Logistics running on Windows and complete your first recovery. All shipment data is simulated, and nothing is ever sent.</p>
<h3>1. Install, first time only</h3>
<p>Using the online version? Skip to step 3. Otherwise, you need Node.js 22.13 or later. Open PowerShell in the project folder and run:</p>
<pre>npm install
npm run setup</pre>
<p>Setup creates a <code>.env</code> file if there isn't one. Open it and set unique values for <code>DEMO_PASSWORD</code> and <code>JUDGE_PASSWORD</code>. Sign-in stays off until you do.</p>
<h3>2. Start</h3>
<pre>npm run dev</pre>
<p>Open <code>http://localhost:3000</code> and sign in with <code>DEMO_USER</code> and <code>DEMO_PASSWORD</code> from <code>.env</code>. To stop the app, press <code>Ctrl+C</code> in PowerShell.</p>
<h3>3. Know the buttons</h3>
${img("dashboard", "Dashboard with the main button and demo controls", "The dashboard before a run.", "82mm")}
<table><tbody>
<tr><td>Run recovery agent</td><td>Finds affected shipments, compares routes, checks documents and writes drafts</td></tr>
<tr><td>Replay with withdrawn quote</td><td>Removes the Fujairah option and compares the routes again</td></tr>
<tr><td>Simulate AI outage</td><td>Shows the agent stopping safely, then offers a labelled recorded run</td></tr>
<tr><td>Reset demo</td><td>Restores the starting scenario and clears drafts and history</td></tr>
<tr><td>Sign out</td><td>Ends the session. The next sign-in starts fresh.</td></tr>
</tbody></table>
<section class="chapter">
<h2>Your first recovery</h2>
<ol>
<li>Click <strong>Run recovery agent</strong> and wait for "Recovery prepared."</li>
<li>Read the three recommendations: Fujairah and bonded truck, 9 days, USD 2,650, medium risk.</li>
<li>Check that Sohar is rejected and that three documents need to change for each shipment.</li>
<li>Click a shipment reference to see its timeline, documents and all five routes. Then return to the dashboard.</li>
<li>Under <strong>Draft communications</strong>, edit a draft if you like. Click <strong>Approve to simulated outbox</strong> or <strong>Reject</strong>.</li>
<li>Check that "1 queued" appears above the drafts after one approval.</li>
<li>Click <strong>Replay with withdrawn quote</strong>. The recommendation changes to waiting: 24 days, USD 1,800, high risk.</li>
<li>Click <strong>Reset demo</strong> before the next demonstration.</li>
</ol>
${img("drafts", "Draft communications with Approve and Reject buttons", "You decide on every draft.", "118mm")}
<h3>If something goes wrong</h3>
<table><tbody>
<tr><td>Page does not open</td><td>Check that <code>npm run dev</code> is still running in PowerShell.</td></tr>
<tr><td>Sign-in fails</td><td>Check <code>.env</code>, then restart the app. After ten failed attempts, wait 15 minutes.</td></tr>
<tr><td>AI model unavailable</td><td>The recovery still works. Check the credit in the OpenAI account.</td></tr>
<tr><td>Fujairah stays rejected</td><td>Click <strong>Reset demo</strong>.</td></tr>
<tr><td>Need a clean start</td><td>Stop the app, run <code>npm run reset</code>, then <code>npm run dev</code>. This deletes every sandbox.</td></tr>
</tbody></table>
<p><strong>For judges:</strong> sign in with any username that starts with <code>judge</code> and the judge password. Every sign-in has its own sandbox.</p>
</section>`,
  "@page { margin: 16mm 20mm 16mm } h3 { margin-top: 4.5mm } td:first-child { white-space: nowrap; width: 52mm }"
);

async function main() {
  const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true });
  try {
    for (const [file, html] of [["handbook.pdf", handbook], ["quickstart.pdf", quick]]) {
      const tab = await browser.newPage();
      await tab.setContent(html, { waitUntil: "load" });
      await tab.pdf({ path: path.join(outDir, file), preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
      await tab.close();
      console.log(`Wrote docs/pdf/${file}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
