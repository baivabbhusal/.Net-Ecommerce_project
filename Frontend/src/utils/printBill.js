/* ════════════════════════════════════════════════════════════════════════
   PrintBill — thermal roll (58/80mm), 4x6 card, and A4 top-half invoice
   printing utility.
   ════════════════════════════════════════════════════════════════════════ */

import JsBarcode from 'jsbarcode';

// ─── Font stack ─────────────────────────────────────────────────────────
const FONT_FAMILY_PRIMARY =
  "'Roboto Condensed', 'Arial Narrow', 'Liberation Sans Narrow', 'Nimbus Sans Narrow', 'Helvetica Condensed', 'Arial', sans-serif-condensed, sans-serif";

const GOOGLE_FONTS_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@400;700&display=swap');";

// ─── Small formatting helpers ───────────────────────────────────────────

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function money(n) {
  return Number(n || 0).toFixed(2);
}

function formatTaxRate(rate) {
  const n = Number(rate) || 0;
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function capText(str, max = 90) {
  const s = String(str ?? '');
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

function cleanField(v) {
  const s = (v ?? '').toString().trim();
  return s.length ? s : '';
}

function numberToWords(num) {
  if (!num || isNaN(num)) return 'Zero';
  const a = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const b = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];
  function convert(n) {
    if (n < 20) return a[n];
    if (n < 100)
      return b[Math.floor(n / 10)] + (n % 10 !== 0 ? '-' + a[n % 10] : '');
    if (n < 1000)
      return (
        a[Math.floor(n / 100)] +
        ' Hundred' +
        (n % 100 !== 0 ? ' and ' + convert(n % 100) : '')
      );
    if (n < 100000)
      return (
        convert(Math.floor(n / 1000)) +
        ' Thousand' +
        (n % 1000 !== 0 ? ' ' + convert(n % 1000) : '')
      );
    if (n < 10000000)
      return (
        convert(Math.floor(n / 100000)) +
        ' Lakh' +
        (n % 100000 !== 0 ? ' ' + convert(n % 100000) : '')
      );
    return (
      convert(Math.floor(n / 10000000)) +
      ' Crore' +
      (n % 10000000 !== 0 ? ' ' + convert(n % 10000000) : '')
    );
  }
  return 'In Words: ' + convert(Math.floor(num)) + ' Only';
}

function normalizeInvoice(data) {
  const items = data.items || [];
  const payments = data.payments || [];
  const discountVal = Number(data.discountAmount) || 0;
  const taxSummary = (Array.isArray(data.taxSummary) ? data.taxSummary : [])
    .map((t) => ({
      rate: Number(t.rate) || 0,
      base: Number(t.base) || 0,
      amount: Number(t.amount) || 0,
    }))
    .filter((t) => t.rate > 0 && t.amount > 0);
  const taxVal =
    taxSummary.length > 0
      ? taxSummary.reduce((s, t) => s + t.amount, 0)
      : Number(data.taxAmount) || 0;
  const paidAmt =
    Number(data.paidAmount) ||
    payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const total = Number(data.total) || 0;
  const returnAmt =
    Number(data.returnAmount) || (paidAmt > total ? paidAmt - total : 0);

  return {
    items,
    payments,
    discountVal,
    taxVal,
    taxSummary,
    total,
    returnAmt,
    hasPayments: payments.length > 0,
    paymentModeLabel:
      payments.length > 0
        ? payments.map((p) => p.method).join(', ')
        : data.paymentType || 'Paid Online',
  };
}

// ─── Item table column widths — computed from REAL data ─────────────────
function computeItemColumnWidths(inv) {
  const items = inv.items;
  const snDigits = Math.max(2, String(items.length).length);
  const hsChars = Math.max(
    7,
    ...items.map((it) => cleanField(it.hsCode || it.sku).length)
  );
  const qtyChars = Math.max(
    3,
    ...items.map((it) => String(it.quantity ?? '').length)
  );
  const priceChars = Math.max(
    5,
    ...items.map((it) => money(it.rate || it.unitPrice || it.price).length)
  );
  const totalChars = Math.max(
    5,
    ...items.map((it) =>
      money(it.amount || (it.quantity || 1) * (it.unitPrice || it.price || 0))
        .length
    )
  );

  return {
    sn: snDigits + 1,
    hs: hsChars + 1,
    qty: qtyChars + 1,
    price: priceChars + 1,
    total: totalChars + 1,
  };
}

// ─── Scan-safe Code128B barcode sizing ──────────────────────────────────
const MM_PER_PX = 25.4 / 96;
const pxFromMm = (mm) => mm / MM_PER_PX;

const MIN_MODULE_MM = 0.33;
const MAX_MODULE_MM = 0.5;
const QUIET_ZONE_MODULES = 10;
const MIN_QUIET_ZONE_MM = 6.35;

const estimateCode128Modules = (value) =>
  11 * (String(value || '').length + 2) + 13;

function computeModuleWidthPx(value, printableWidthMm) {
  const modules = estimateCode128Modules(value);
  let moduleMm = (printableWidthMm - 2 * MIN_QUIET_ZONE_MM) / modules;
  moduleMm = Math.min(MAX_MODULE_MM, Math.max(MIN_MODULE_MM, moduleMm));
  return pxFromMm(moduleMm);
}

function computeQuietZonePx(moduleWidthPx) {
  return Math.max(
    moduleWidthPx * QUIET_ZONE_MODULES,
    pxFromMm(MIN_QUIET_ZONE_MM)
  );
}

function buildInvoiceBarcodeMarkup(value, printableWidthMm, heightMm) {
  if (!value || typeof document === 'undefined') return '';
  const moduleWidthPx = computeModuleWidthPx(value, printableWidthMm);
  const quietZonePx = computeQuietZonePx(moduleWidthPx);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  try {
    if (typeof JsBarcode === 'function') {
      JsBarcode(svg, value, {
        format: 'CODE128B',
        width: moduleWidthPx,
        height: pxFromMm(heightMm),
        marginLeft: quietZonePx,
        marginRight: quietZonePx,
        marginTop: 4,
        marginBottom: 4,
        fontSize: 11,
        fontOptions: 'normal',
        font: "'Roboto Condensed', 'Arial Narrow', sans-serif",
        textMargin: 3,
        displayValue: true,
        background: '#ffffff',
        lineColor: '#000000',
      });
    }
  } catch (err) {
    console.error('Invoice barcode generation failed:', err);
    return '';
  }
  return new XMLSerializer().serializeToString(svg);
}

// ─── Per-format layout profiles ─────────────────────────────────────────
const FORMAT_PROFILES = {
  pos80: {
    pageWidthMm: 80,
    printableWidthMm: 76,
    marginMm: 1,
    fontPx: 16,
    metaFontPx: 15,
    headingPx: 19,
    barcodeHeightMm: 13,
  },
  '4x6': {
    pageWidthMm: 101.6,
    printableWidthMm: 95,
    marginMm: 1.5,
    fontPx: 17,
    metaFontPx: 16,
    headingPx: 20,
    barcodeHeightMm: 15,
  },
  a4: {
    pageWidthMm: 210,
    printableWidthMm: 196,
    marginMm: 7,
    fontPx: 18,
    metaFontPx: 17,
    headingPx: 22,
    barcodeHeightMm: 17,
  },
};

// ─── Shared block renderers ─────────────────────────────────────────────

function renderHeaderBlock(data) {
  const phone = cleanField(data.shopPhone);
  return `
    <div class="center">
      <div class="shop-name">${escapeHtml(data.shopName || 'DanfeShop')}</div>
      <div class="shop-meta">
        ${escapeHtml(data.shopAddress || 'Kathmandu, Nepal')}${phone ? `, ${escapeHtml(phone)}` : ''}
        ${data.panNumber ? `<br>PAN/VAT: ${escapeHtml(data.panNumber)}` : '<br>PAN/VAT: 601234567'}
      </div>
    </div>
    <div class="doc-label">Tax Invoice</div>`;
}

function renderMetaBlock(data) {
  const row = (label, value) =>
    `<div class="meta-row"><span class="label">${escapeHtml(label)}</span><span class="colon">:</span><span class="meta-val">${escapeHtml(value)}</span></div>`;

  const clientName = cleanField(data.clientName) || 'Valued Customer';
  const clientAddress = cleanField(data.clientAddress) || '-';
  const clientPhone = cleanField(data.clientPhone) || '-';

  return `
    <div class="meta">
      <div class="meta-col">
        ${row('Customer', clientName)}
        ${row('Address', clientAddress)}
        ${row('Date', data.date)}
        ${data.printedBy ? row('Printed By', data.printedBy) : ''}
      </div>
      <div class="meta-col right">
        ${row('Invoice', data.invoiceNo || data.invoiceNumber)}
        ${row('Phone', clientPhone)}
        ${row('Time', data.time)}
        ${data.tableNumber ? row('Table', data.tableNumber) : ''}
      </div>
    </div>`;
}

function renderItemsBlock(inv) {
  const w = computeItemColumnWidths(inv);
  const colCount = 6;

  const colgroup = `
    <colgroup>
      <col style="width:${w.sn}ch">
      <col>
      <col style="width:${w.hs}ch">
      <col style="width:${w.qty}ch">
      <col style="width:${w.price}ch">
      <col style="width:${w.total}ch">
    </colgroup>`;

  const headRow = `
    <tr>
      <th class="l">SN</th>
      <th class="l">Item</th>
      <th class="c">HS/SKU</th>
      <th class="r">Qty</th>
      <th class="r">Price</th>
      <th class="r">Total</th>
    </tr>`;

  const rows = inv.items
    .map((it, i) => {
      const desc = it.description || it.productName || it.name || 'Product';
      const code = it.hsCode || it.sku || '-';
      const qty = it.quantity || 1;
      const rate = it.rate || it.unitPrice || it.price || 0;
      const amount = it.amount || qty * rate;

      return `
<tr>
  <td class="l">${i + 1}</td>
  <td class="l desc">${escapeHtml(capText(desc))}</td>
  <td class="c">${escapeHtml(cleanField(code))}</td>
  <td class="r">${escapeHtml(String(qty))}</td>
  <td class="r">${money(rate)}</td>
  <td class="r strong">${money(amount)}</td>
</tr>`;
    })
    .join('');

  return `
    <table class="items-table">
      ${colgroup}
      <thead>${headRow}</thead>
      <tbody>
        <tr class="divider-row"><td colspan="${colCount}"><hr class="divider"></td></tr>
        ${rows || `<tr><td colspan="${colCount}" class="empty-note">No items</td></tr>`}
      </tbody>
    </table>`;
}

function renderTotalsBlock(data, inv) {
  const taxRows = inv.taxSummary.length
    ? inv.taxSummary
        .map(
          (t) =>
            `<div class="row"><span>Tax ${escapeHtml(formatTaxRate(t.rate))}%</span><span>${money(t.amount)}</span></div>`
        )
        .join('')
    : inv.taxVal > 0
      ? `<div class="row"><span>Tax (13%)</span><span>${money(inv.taxVal)}</span></div>`
      : '';

  const totalTaxRow =
    inv.taxSummary.length > 1
      ? `<div class="row"><span>Total Tax</span><span>${money(inv.taxVal)}</span></div>`
      : '';

  return `
    <hr class="divider">
    <div class="row"><span>Sub Total</span><span>${money(data.subtotal || inv.total)}</span></div>
    ${inv.discountVal > 0 ? `<div class="row"><span>Discount</span><span>-${money(inv.discountVal)}</span></div>` : ''}
    ${taxRows}
    ${totalTaxRow}
    <hr class="divider">
    <div class="net-row"><span>Net Amount (NPR)</span><span>Rs. ${money(inv.total)}</span></div>
    <hr class="divider">`;
}

function renderFooterBlock(data, inv, barcodeMarkup) {
  return `
    <div class="footer-info">
      <div>${numberToWords(inv.total)}</div>
      <div>Printed On: ${escapeHtml(data.date)} ${escapeHtml(data.time)}</div>
      <div>Payment Method: ${escapeHtml(data.paymentType || inv.paymentModeLabel)}</div>
      ${inv.returnAmt > 0 ? `<div>Change Returned: Rs. ${money(inv.returnAmt)}</div>` : ''}
    </div>
    ${barcodeMarkup ? `<div class="barcode-wrap">${barcodeMarkup}</div>` : ''}
    <hr class="divider">
    <div class="footer-msg">Thank You for Shopping with ${escapeHtml(data.shopName || 'DanfeShop')}!</div>
    <div class="footer-sub">We hope to see you again soon</div>`;
}

function estimateContentLines(data, inv) {
  const headerLines = 3 + (data.panNumber ? 1 : 0);
  const metaLines = 3 + (data.printedBy || data.tableNumber ? 1 : 0);
  const itemsHeaderLines = 2;
  const itemLines = Math.max(1, inv.items.length);
  const taxLineCount = inv.taxSummary.length || (inv.taxVal > 0 ? 1 : 0);
  const totalsLines =
    3 +
    (inv.discountVal > 0 ? 1 : 0) +
    taxLineCount +
    (inv.taxSummary.length > 1 ? 1 : 0) +
    2;
  const footerLines = 3 + (inv.returnAmt > 0 ? 1 : 0) + 5;
  return (
    headerLines +
    metaLines +
    itemsHeaderLines +
    itemLines +
    totalsLines +
    footerLines
  );
}

// ─── Shared CSS ─────────────────────────────────────────────────────────
function buildSharedCSS(profile) {
  return `
    ${GOOGLE_FONTS_IMPORT}
    * { box-sizing: border-box; margin: 0; padding: 0; }

    html, body {
      background: #fff;
      color: #000;
      font-family: ${FONT_FAMILY_PRIMARY};
      font-stretch: condensed;
      font-size: ${profile.fontPx}px;
      line-height: 1.35;
      font-weight: 400;
      font-variant-numeric: tabular-nums lining-nums;
      font-feature-settings: "tnum" 1, "lnum" 1;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    .center { text-align: center; }
    .shop-name { font-size: ${profile.headingPx}px; font-weight: 700; letter-spacing: 0.3px; }
    .shop-meta { margin-bottom: 2px; font-size: ${profile.metaFontPx}px; }
    .doc-label { text-align: center; margin: 3px 0; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; font-size: ${profile.metaFontPx}px; }

    .meta { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 2px; }
    .meta-col { flex: 1; min-width: 0; }
    .meta-row {
      display: grid;
      grid-template-columns: 9ch auto 1fr;
      column-gap: 2px;
      font-size: ${profile.metaFontPx}px;
      padding: 0;
    }
    .meta-col.right .meta-row { grid-template-columns: 8ch auto 1fr; }
    .meta-row .label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 700; }
    .meta-row .colon { text-align: center; }
    .meta-val { min-width: 0; overflow-wrap: anywhere; text-align: left; }

    .divider { border: none; border-top: 1px dashed #000; margin: 3px 0; }

    .items-table { width: 100%; margin-top: 3px; border-collapse: collapse; table-layout: fixed; }
    .items-table th, .items-table td { padding: 1px 1px; vertical-align: top; }
    .items-table thead th { font-weight: 700; font-size: ${profile.metaFontPx}px; text-transform: uppercase; }
    .items-table tbody td { font-size: ${profile.fontPx}px; }
    .items-table td.desc { overflow-wrap: anywhere; word-break: break-word; }
    .items-table td.strong { font-weight: 700; }
    .items-table .divider-row td { padding: 0; }
    .items-table .empty-note { text-align: center; padding: 8px 0; font-size: ${profile.metaFontPx}px; }

    .l { text-align: left; }
    .c { text-align: center; }
    .r { text-align: right; white-space: nowrap; }

    .row, .net-row { display: flex; justify-content: space-between; gap: 16px; margin: 1px 0; }
    .net-row { font-size: ${profile.headingPx - 1}px; font-weight: 700; }

    .footer-info { margin-top: 4px; font-size: ${profile.metaFontPx}px; }
    .footer-info > div { margin-bottom: 1px; overflow-wrap: anywhere; }

    .barcode-wrap { display: flex; justify-content: center; margin: 4px 0; }
    .barcode-wrap svg { max-width: 100%; height: auto; shape-rendering: crispEdges; }

    .footer-msg { text-align: center; margin-top: 6px; font-weight: 700; font-size: ${profile.metaFontPx}px; }
    .footer-sub { text-align: center; margin-bottom: 2px; font-size: ${Math.max(profile.metaFontPx - 2, 9)}px; }
  `;
}

// ─── Format: POS roll (80mm, auto height) ───────────────────────────────
function buildPos80HTML(data) {
  const profile = FORMAT_PROFILES.pos80;
  const inv = normalizeInvoice(data);
  const barcodeMarkup = buildInvoiceBarcodeMarkup(
    data.invoiceNo || data.invoiceNumber,
    profile.printableWidthMm,
    profile.barcodeHeightMm
  );

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Receipt - ${escapeHtml(data.invoiceNo || data.invoiceNumber)}</title>
      <style>
        @page { size: ${profile.pageWidthMm}mm auto; margin: 0; }
        ${buildSharedCSS(profile)}
        .receipt { width: 100%; padding: ${profile.marginMm}mm; }
      </style>
    </head>
    <body>
      <div class="receipt">
        ${renderHeaderBlock(data)}
        ${renderMetaBlock(data)}
        ${renderItemsBlock(inv)}
        ${renderTotalsBlock(data, inv)}
        ${renderFooterBlock(data, inv, barcodeMarkup)}
      </div>
    </body>
    </html>`;
}

// ─── Format: fixed-dimension card (4x6 thermal label / A4 top half) ────
function buildCardHTML(data, format) {
  const profile = FORMAT_PROFILES[format] || FORMAT_PROFILES['4x6'];
  const isThermal = format === '4x6';
  const inv = normalizeInvoice(data);
  const barcodeMarkup = buildInvoiceBarcodeMarkup(
    data.invoiceNo || data.invoiceNumber,
    profile.printableWidthMm,
    profile.barcodeHeightMm
  );

  const pageSizeCSS = isThermal
    ? '@page { size: 4in 6in; margin: 0; }'
    : '@page { size: A4 portrait; margin: 0; } @page :first { margin: 0; }';

  const pageWidthCSS = isThermal ? '4in' : '210mm';
  const pageHeightCSS = isThermal ? '6in' : '297mm';
  const halfHeightCSS = isThermal ? '6in' : '148.5mm';
  const halfHeightMm = isThermal ? 152.4 : 148.5;
  const padMm = isThermal ? 1.5 : 7;

  const estimatedLines = estimateContentLines(data, inv);
  const lineHeightPx = profile.fontPx * 1.35;
  const availableHeightPx = pxFromMm(halfHeightMm - padMm * 2);
  const neededHeightPx = estimatedLines * lineHeightPx;
  const scale = Math.max(0.6, Math.min(1, availableHeightPx / neededHeightPx));

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Invoice - ${escapeHtml(data.invoiceNo || data.invoiceNumber)}</title>
      <style>
        ${pageSizeCSS}
        ${buildSharedCSS(profile)}

        html, body { width: ${pageWidthCSS}; height: ${pageHeightCSS}; }
        .print-root { position: absolute; top: 0; left: 0; width: ${pageWidthCSS}; height: ${pageHeightCSS}; }
        .page-pad {
          width: 100%; height: ${halfHeightCSS};
          padding: ${padMm}mm;
          display: flex; align-items: flex-start;
        }
        .invoice-card {
          width: 100%;
          display: flex; flex-direction: column; justify-content: space-between;
        }
      </style>
    </head>
    <body>
      <div class="print-root">
        <div class="page-pad">
          <div class="invoice-card">
            <div>
              ${renderHeaderBlock(data)}
              ${renderMetaBlock(data)}
              ${renderItemsBlock(inv)}
            </div>
            <div>
              ${renderTotalsBlock(data, inv)}
              ${renderFooterBlock(data, inv, barcodeMarkup)}
            </div>
          </div>
        </div>
      </div>
    </body>
    </html>`;
}

function buildHTML(data, format) {
  if (format === 'pos80') return buildPos80HTML(data);
  return buildCardHTML(data, format);
}

export function buildBillPreviewHtml(data, format = 'pos80') {
  return buildHTML(data, format);
}

export function printBill(data, format = 'pos80') {
  return new Promise((resolve) => {
    const html = buildHTML(data, format);

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '-10000px';
    iframe.style.bottom = '-10000px';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const cleanup = () => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    };

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    iframe.contentWindow.onload = () => {
      setTimeout(() => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();

        const mediaQueryList = iframe.contentWindow.matchMedia
          ? iframe.contentWindow.matchMedia('print')
          : null;

        const afterPrint = () => {
          setTimeout(() => {
            cleanup();
            resolve();
          }, 100);
        };

        if (mediaQueryList) {
          const handler = (mql) => {
            if (!mql.matches) {
              afterPrint();
              if (mediaQueryList.removeEventListener) {
                mediaQueryList.removeEventListener('change', handler);
              } else if (mediaQueryList.removeListener) {
                mediaQueryList.removeListener(handler);
              }
            }
          };
          if (mediaQueryList.addEventListener) {
            mediaQueryList.addEventListener('change', handler);
          } else if (mediaQueryList.addListener) {
            mediaQueryList.addListener(handler);
          }

          setTimeout(() => {
            if (mediaQueryList.removeEventListener) {
              mediaQueryList.removeEventListener('change', handler);
            } else if (mediaQueryList.removeListener) {
              mediaQueryList.removeListener(handler);
            }
            afterPrint();
          }, 10000);
        } else {
          setTimeout(afterPrint, 2000);
        }
      }, 250);
    };

    setTimeout(cleanup, 120000);
  });
}

export function buildInvoiceData(opts = {}) {
  const now = new Date();
  const invCode =
    opts.invoiceNo ||
    opts.invoiceNumber ||
    opts.id ||
    `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${now.getTime().toString().slice(-4)}`;

  return {
    shopName: opts.shopName || 'DanfeShop',
    shopAddress: opts.shopAddress || 'Kathmandu, Nepal',
    shopPhone: opts.shopPhone || '+977 1-4567890',
    invoiceNo: invCode,
    invoiceNumber: invCode,
    date: opts.date || now.toLocaleDateString('en-CA'),
    time:
      opts.time ||
      now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    clientName: cleanField(opts.clientName || opts.fullName || opts.customerName),
    clientPhone: cleanField(
      opts.clientPhone ?? opts.phone ?? opts.customerPhone ?? opts.mobile
    ),
    clientAddress: cleanField(
      opts.clientAddress ??
        opts.address ??
        opts.customerAddress ??
        opts.shippingAddress
    ),
    staffName: opts.staffName || '',
    printedBy: opts.printedBy || opts.user?.fullName || 'Online Checkout',
    tableNumber: opts.tableNumber || '',
    paymentType: opts.paymentType || 'Online Payment (Simulated / Card)',
    type: opts.type || 'Order Invoice',
    items: opts.items || [],
    subtotal: opts.subtotal || opts.totalAmount || opts.total || 0,
    discountAmount: opts.discountAmount || 0,
    discountPercentage: opts.discountPercentage || 0,
    taxAmount: opts.taxAmount || 0,
    taxableBase: opts.taxableBase || 0,
    taxSummary: opts.taxSummary || [],
    total: opts.total || opts.totalAmount || 0,
    payments:
      opts.payments || [
        {
          method: opts.paymentType || 'Online Payment',
          amount: opts.total || opts.totalAmount || 0,
        },
      ],
    paidAmount: opts.paidAmount || opts.total || opts.totalAmount || 0,
    returnAmount: opts.returnAmount || 0,
    panNumber: opts.panNumber || '601234567',
  };
}
