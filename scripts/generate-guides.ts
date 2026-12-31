import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";

const root = process.cwd();
const outDir = path.join(root, "docs", "pdf");
fs.mkdirSync(outDir, { recursive: true });

function writePdf(fileName: string, title: string, pages: Array<{ heading: string; body: string; image?: string }>) {
  const file = path.join(outDir, fileName);
  const doc = new PDFDocument({ margin: 50, size: "A4" });
  const stream = fs.createWriteStream(file);
  doc.pipe(stream);
  doc.fontSize(20).text(title);
  doc.moveDown();
  doc.fontSize(11).fillColor("#333333").text("Resolve Ops Logistics. Simulated championship demonstration. 31 December 2026.");
  for (const page of pages) {
    doc.addPage();
    doc.fillColor("#000000").fontSize(16).text(page.heading);
    doc.moveDown();
    doc.fontSize(11).text(page.body, { align: "left" });
    if (page.image) {
      const imagePath = path.join(root, page.image);
      if (fs.existsSync(imagePath)) {
        doc.moveDown();
        doc.image(imagePath, { fit: [500, 280] });
      }
    }
  }
  doc.end();
  return new Promise<void>((resolve, reject) => {
    stream.on("finish", () => resolve());
    stream.on("error", reject);
  });
}

async function main() {
  await writePdf("quickstart.pdf", "Quick start", [
    {
      heading: "Install and run",
      body: "Install Node.js 22 or later. In the project folder run: copy .env.example .env, npm install, npm run setup, npm run reset, npm run dev. Open http://localhost:3000 and sign in with the demo values from .env.",
      image: "docs/images/login.png",
    },
    {
      heading: "First demonstration",
      body: "Click Run recovery agent. Confirm three affected shipments, the rejected Sohar route and the document mismatch. Approve or reject a draft. Replay with withdrawn quote. Reset demo when finished.",
      image: "docs/images/dashboard.png",
    },
  ]);

  await writePdf("handbook.pdf", "Heidi handbook", [
    {
      heading: "Open the workspace",
      body: "Start the app, open http://localhost:3000 and sign in. The banner says the shipment data is simulated. A judge username that starts with judge opens a separate sandbox.",
      image: "docs/images/login.png",
    },
    {
      heading: "Read the dashboard",
      body: "The dashboard shows the disruption source and date, three affected shipments, one delivered control shipment, and a schematic map. The map is not live tracking.",
      image: "docs/images/dashboard.png",
    },
    {
      heading: "Run the agent",
      body: "Click Run recovery agent. The workspace lists each tool step and source. The agent rejects paused routes, flags document mismatches and ignores hidden instructions in documents.",
      image: "docs/images/workspace.png",
    },
    {
      heading: "Inspect a shipment",
      body: "Open a shipment reference to see the timeline, simulated documents and route comparison. Cost, days and risk come from stored route records.",
      image: "docs/images/shipment.png",
    },
    {
      heading: "Approve or reject",
      body: "Edit a draft if needed. Approve writes only to the simulated outbox. Reject leaves the outbox unchanged. The action history records the decision. The agent cannot send, book, pay or file customs.",
    },
    {
      heading: "Replan, outage and reset",
      body: "Replay with withdrawn quote makes the agent compare routes again. Simulate AI outage shows a clear failure and offers a labelled recorded run. Reset demo restores the starting scenario.",
      image: "docs/images/routes.png",
    },
  ]);

  await writePdf("pitch-deck.pdf", "Resolve Ops Logistics pitch deck", [
    { heading: "Cover", body: "Resolve Ops Logistics. An import-recovery agent for Dubai importers. Best Business AI Agent." },
    { heading: "1. Business concept and agent", body: "When a route breaks, the agent finds affected shipments, compares workable alternatives, checks paperwork and prepares a recovery for approval." },
    { heading: "2. Problem and solution", body: "Heidi experienced a delay of around 90 days and needed alternative routing. December 2026 carrier updates described constrained Gulf gateways." },
    { heading: "4. How the agent works and demo", body: "Embed the two-minute demo on this slide. Show trigger, tools, rejected route, document mismatch, approval and replan.", image: "docs/images/workspace.png" },
    { heading: "3. Customers and market", body: "Small and mid-sized Dubai importers on China, Taiwan and USA corridors. No interview results are claimed yet." },
    { heading: "5. Architecture and safety", body: "Next.js, SQLite, rule engine, optional AI explanation, server approval gate. No send, book or pay tool." },
    { heading: "6. Performance metrics", body: "Local tests cover matching, paused routes, approval, hidden instructions, judge isolation and replan. These are test results, not customer outcomes." },
    { heading: "7. User validation", body: "Grounded in Heidi's experience and dated public sources. Importer conversations are still outstanding." },
    { heading: "8. Differentiation and competition", body: "Existing control towers sell disruption tools. A Resolve Ops route counts only if documents, arrival port and carrier rules support it." },
    { heading: "9. Revenue model", body: "Proposed monthly subscription for SME importers. No current revenue is claimed." },
    { heading: "10. Go-to-market", body: "Start in Dubai on the three demo corridors. Expand by corridor after the recovery workflow is trusted." },
    { heading: "11. Roadmap", body: "Now: labelled recovery demo. Next: hosted judge access and importer file import. Later: other Resolve Ops products." },
    { heading: "12. Founders and team", body: "Heidi is the registered participant and presenter. Team naming is confirmed only for registered members." },
    { heading: "Thank you", body: "Resolve Ops Logistics prepares a recovery the importer can approve." },
  ]);

  console.log("Wrote docs/pdf/quickstart.pdf, handbook.pdf and pitch-deck.pdf");
}

main();
