// PDF preview using self-hosted PDF.js (legacy build for wide browser support).
// The page works without this script: "Open PDF" and "Download PDF" links are always present.
const body = document.body;
const url = body.dataset.pdf;
const base = body.dataset.vendor;
const status = document.getElementById("status");
const container = document.getElementById("viewerContainer");
const MAX_SCALE = 1.25;

function fail() {
  const dl = document.querySelector(".btn.primary");
  status.classList.remove("done");
  status.innerHTML = "";
  const p = document.createElement("p");
  p.append("The preview could not be shown in this browser. ");
  const open = document.createElement("a");
  open.href = url; open.textContent = "Open PDF";
  const down = document.createElement("a");
  down.href = dl.getAttribute("href"); down.textContent = "Download PDF";
  down.setAttribute("download", dl.getAttribute("download"));
  p.append(open, " or ", down, ".");
  status.append(p);
}

async function start() {
  const pdfjsLib = await import(`${base}/build/pdf.min.mjs`);
  globalThis.pdfjsLib = pdfjsLib;
  pdfjsLib.GlobalWorkerOptions.workerSrc = `${base}/build/pdf.worker.min.mjs`;
  const v = await import(`${base}/web/pdf_viewer.mjs`);

  const eventBus = new v.EventBus();
  const linkService = new v.PDFLinkService({
    eventBus,
    externalLinkTarget: 2,            // LinkTarget.BLANK: open links in a new tab
    externalLinkRel: "noopener noreferrer",
  });
  const viewer = new v.PDFViewer({ container, eventBus, linkService, textLayerMode: 1 });
  linkService.setViewer(viewer);

  const fit = () => {
    viewer.currentScaleValue = "page-width";
    if (viewer.currentScale > MAX_SCALE) viewer.currentScale = MAX_SCALE;
  };
  eventBus.on("pagesinit", () => { fit(); container.scrollTop = 0; status.classList.add("done"); });
  eventBus.on("annotationlayerrendered", () => {
    container.querySelectorAll('.annotationLayer a[href^="mailto:"]').forEach((a) => a.removeAttribute("target"));
  });

  let t;
  let lastW = container.clientWidth;
  new ResizeObserver(() => {
    if (Math.abs(container.clientWidth - lastW) < 2) return;
    lastW = container.clientWidth;
    clearTimeout(t); t = setTimeout(fit, 120);
  }).observe(container);

  const doc = await pdfjsLib.getDocument({ url, isEvalSupported: false }).promise;
  viewer.setDocument(doc);
  linkService.setDocument(doc, null);
}

start().catch((e) => { console.error(e); fail(); });
