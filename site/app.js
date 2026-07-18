(function () {
  const STORAGE_KEY = 'ruler.pxPerMm';
  const UNIT_KEY = 'ruler.unit';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const RULER_WIDTH = 62;

  let pxPerMm = parseFloat(localStorage.getItem(STORAGE_KEY)) || null;
  let unit = localStorage.getItem(UNIT_KEY) === 'in' ? 'in' : 'cm';
  let workingPxPerMm = null;

  const svg = document.getElementById('ruler');
  const modal = document.getElementById('cal-modal');
  const calBtn = document.getElementById('cal-btn');
  const cancelBtn = document.getElementById('cal-cancel');
  const saveBtn = document.getElementById('cal-save');
  const phoneSelect = document.getElementById('phone-select');
  const refSelect = document.getElementById('ref-select');
  const slider = document.getElementById('cal-slider');
  const refShape = document.getElementById('ref-shape');
  const toggleButtons = document.querySelectorAll('.unit-toggle button');

  function addLine(y, len, sw) {
    const l = document.createElementNS(SVG_NS, 'line');
    l.setAttribute('x1', 0);
    l.setAttribute('x2', len);
    l.setAttribute('y1', y);
    l.setAttribute('y2', y);
    l.setAttribute('stroke', 'currentColor');
    l.setAttribute('stroke-width', sw);
    l.setAttribute('stroke-linecap', 'square');
    svg.appendChild(l);
  }

  function addLabel(y, x, text) {
    const t = document.createElementNS(SVG_NS, 'text');
    t.setAttribute('x', x);
    t.setAttribute('y', y + 4);
    t.setAttribute('font-size', 11);
    t.setAttribute('font-family', '-apple-system, system-ui, sans-serif');
    t.setAttribute('font-weight', 600);
    t.setAttribute('fill', 'currentColor');
    t.textContent = text;
    svg.appendChild(t);
  }

  function renderRuler() {
    if (!pxPerMm) return;
    const h = window.innerHeight;
    svg.setAttribute('viewBox', `0 0 ${RULER_WIDTH} ${h}`);
    svg.setAttribute('width', RULER_WIDTH);
    svg.setAttribute('height', h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const baseline = document.createElementNS(SVG_NS, 'line');
    baseline.setAttribute('x1', 0.5);
    baseline.setAttribute('x2', 0.5);
    baseline.setAttribute('y1', 0);
    baseline.setAttribute('y2', h);
    baseline.setAttribute('stroke', 'currentColor');
    baseline.setAttribute('stroke-width', 1);
    svg.appendChild(baseline);

    if (unit === 'cm') {
      const totalMm = Math.floor(h / pxPerMm);
      for (let mm = 0; mm <= totalMm; mm++) {
        const y = mm * pxPerMm;
        let len, sw;
        if (mm % 10 === 0) { len = 32; sw = 1.4; }
        else if (mm % 5 === 0) { len = 20; sw = 1; }
        else { len = 10; sw = 0.6; }
        addLine(y, len, sw);
        if (mm % 10 === 0 && mm > 0) {
          addLabel(y, len + 6, String(mm / 10));
        }
      }
    } else {
      const pxPerIn = pxPerMm * 25.4;
      const pxPerSixteenth = pxPerIn / 16;
      const total = Math.floor(h / pxPerSixteenth);
      for (let n = 0; n <= total; n++) {
        const y = n * pxPerSixteenth;
        let len, sw;
        if (n % 16 === 0) { len = 34; sw = 1.4; }
        else if (n % 8 === 0) { len = 24; sw = 1; }
        else if (n % 4 === 0) { len = 18; sw = 0.8; }
        else if (n % 2 === 0) { len = 12; sw = 0.6; }
        else { len = 7; sw = 0.4; }
        addLine(y, len, sw);
        if (n % 16 === 0 && n > 0) {
          addLabel(y, len + 6, String(n / 16));
        }
      }
    }
  }

  function setUnit(u) {
    unit = u;
    localStorage.setItem(UNIT_KEY, u);
    toggleButtons.forEach((b) => {
      const active = b.dataset.unit === u;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    renderRuler();
  }
  toggleButtons.forEach((b) => b.addEventListener('click', () => setUnit(b.dataset.unit)));
  setUnit(unit);

  function currentEffectivePxPerMm() {
    return workingPxPerMm * parseFloat(slider.value);
  }

  function updateRefShape() {
    const [wStr, hStr] = refSelect.value.split('|');
    const realW = parseFloat(wStr);
    const realH = parseFloat(hStr);
    const p = currentEffectivePxPerMm();
    const w = realW * p;
    const h = realH * p;
    refShape.style.width = w + 'px';
    refShape.style.height = h + 'px';
    refShape.style.borderRadius = (realW === realH) ? '50%' : '4px';
  }

  function openModal() {
    workingPxPerMm = pxPerMm || 6;
    slider.value = 1;
    phoneSelect.value = '';
    cancelBtn.hidden = !pxPerMm;
    modal.hidden = false;
    updateRefShape();
  }

  function closeModal() {
    modal.hidden = true;
  }

  calBtn.addEventListener('click', openModal);
  cancelBtn.addEventListener('click', () => { if (pxPerMm) closeModal(); });

  phoneSelect.addEventListener('change', () => {
    const ppi = parseFloat(phoneSelect.value);
    if (!ppi) return;
    workingPxPerMm = (ppi / 25.4) / window.devicePixelRatio;
    slider.value = 1;
    updateRefShape();
  });

  refSelect.addEventListener('change', updateRefShape);
  slider.addEventListener('input', updateRefShape);

  saveBtn.addEventListener('click', () => {
    pxPerMm = currentEffectivePxPerMm();
    localStorage.setItem(STORAGE_KEY, String(pxPerMm));
    closeModal();
    renderRuler();
  });

  window.addEventListener('resize', renderRuler);
  window.addEventListener('orientationchange', () => setTimeout(renderRuler, 100));

  if (!pxPerMm) openModal();
  else renderRuler();

  // PWA install
  (function () {
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    const btn = document.getElementById('install-btn');
    let deferred;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    if (isIOS) {
      btn.textContent = '⊕ Install';
      btn.hidden = false;
      btn.addEventListener('click', () => alert('Tap the Share icon, then "Add to Home Screen".'));
      return;
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferred = e;
      btn.hidden = false;
    });
    window.addEventListener('appinstalled', () => { btn.hidden = true; deferred = null; });
    btn.addEventListener('click', async () => {
      if (!deferred) return;
      deferred.prompt();
      const { outcome } = await deferred.userChoice;
      if (outcome === 'accepted') btn.hidden = true;
      deferred = null;
    });
  }());
}());
