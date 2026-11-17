import { Order, OrderItem, CafeSettings } from '@/types';
import { formatCurrency, formatDateTime } from './utils';

export interface PrintThermalOptions {
  html: string;
  title?: string;
  rollWidthMm?: number; // 80 or 58
}

/**
 * Universal POS Thermal Printer Function using an isolated invisible iframe.
 * Avoids browser popup blockers and strips default browser headers (URL, title, timestamp, page numbers).
 */
export function printThermalDocument({ html, title = 'Thermal Receipt', rollWidthMm = 80 }: PrintThermalOptions): Promise<void> {
  return new Promise((resolve) => {
    // Remove existing print iframe if any
    const existingIframe = document.getElementById('thermal-pos-print-iframe');
    if (existingIframe) {
      existingIframe.remove();
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'thermal-pos-print-iframe';
    // Position completely off-screen and invisible
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';

    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      // Fallback to window print
      window.print();
      resolve();
      return;
    }

    const paperSize = rollWidthMm === 58 ? '58mm' : '80mm';
    const contentWidth = rollWidthMm === 58 ? '48mm' : '72mm';

    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${title}</title>
          <style>
            @page {
              size: ${paperSize} auto;
              margin: 0mm !important;
            }
            @media print {
              html, body {
                margin: 0mm !important;
                padding: 0mm !important;
                width: ${paperSize} !important;
                background: #ffffff !important;
                color: #000000 !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: 'Courier New', Courier, monospace, system-ui;
              width: ${contentWidth};
              max-width: 100%;
              margin: 0 auto;
              padding: 2mm 1mm 10mm 1mm;
              font-size: 12px;
              line-height: 1.25;
              color: #000000;
              background: #ffffff;
            }
            .center { text-align: center; }
            .left { text-align: left; }
            .right { text-align: right; }
            .bold { font-weight: 900; }
            .divider { border-top: 1px dashed #000; margin: 4px 0; }
            .double-divider { border-top: 2px dashed #000; margin: 6px 0; }
            .solid-divider { border-top: 1px solid #000; margin: 4px 0; }
            .row { display: flex; justify-content: space-between; }
            .table-head { font-weight: 900; border-bottom: 1px dashed #000; padding-bottom: 2px; }
            .item-row { padding: 3px 0; }
            .notes { font-size: 11px; font-weight: bold; margin-left: 6px; margin-top: 1px; }
            .kot-badge {
              font-size: 22px;
              font-weight: 900;
              border: 2px solid #000;
              padding: 4px 10px;
              display: inline-block;
              margin: 3px 0;
            }
            .table-badge {
              font-size: 16px;
              font-weight: 900;
              margin: 3px 0;
            }
            .grand-total {
              font-size: 16px;
              font-weight: 900;
              padding: 4px 0;
              border-top: 1px dashed #000;
              border-bottom: 2px dashed #000;
              margin: 4px 0;
            }
            .logo-img {
              max-height: 50px;
              max-width: 70px;
              display: block;
              margin: 0 auto 4px auto;
              filter: grayscale(100%) contrast(150%);
            }
          </style>
        </head>
        <body>
          ${html}
        </body>
      </html>
    `;

    doc.open();
    doc.write(fullHtml);
    doc.close();

    // Allow images/styles to render, then print
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error('Error triggering iframe print:', err);
        window.print();
      } finally {
        // Clean up iframe after print dialog closes
        setTimeout(() => {
          iframe.remove();
          resolve();
        }, 1000);
      }
    }, 250);
  });
}

/**
 * Generate Clean 80mm/58mm Thermal Receipt HTML for Customer Bill
 */
export function generateBillThermalHtml({
  order,
  settings,
  customerName,
  customerPhone,
}: {
  order: Order;
  settings: CafeSettings;
  customerName?: string;
  customerPhone?: string;
}): string {
  const items = order.items || [];
  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const formattedDate = formatDateTime(order.created_at);
  const guestPhone = customerPhone || order.customer?.phone || '';
  const guestName = customerName || order.customer?.name || (guestPhone ? 'Valued Guest' : '');

  const isDineIn = order.order_type === 'dine_in';
  const tableDisplay = order.table ? `TABLE: ${order.table.table_number}` : isDineIn ? 'DINE-IN' : order.order_type.toUpperCase();
  const sectionDisplay = order.table?.section_name || '';

  return `
    <!-- Header / Cafe Info -->
    <div class="center">
      ${settings.logo_url ? `<img src="${settings.logo_url}" class="logo-img" alt="${settings.cafe_name}" />` : ''}
      <div class="bold" style="font-size: 15px; text-transform: uppercase;">${settings.cafe_name}</div>
      ${settings.legal_entity_name ? `<div style="font-size: 10px;">${settings.legal_entity_name}</div>` : ''}
      <div style="font-size: 10px;">${settings.address}</div>
      <div style="font-size: 10px;">Ph: ${settings.phone}</div>
      ${settings.gstin ? `<div class="bold" style="font-size: 10px; margin-top: 2px;">GSTIN: ${settings.gstin}</div>` : ''}
      ${settings.fssai_lic_no ? `<div style="font-size: 9px;">FSSAI: ${settings.fssai_lic_no}</div>` : ''}
    </div>

    <div class="solid-divider"></div>

    <!-- Bill Meta Details -->
    <div style="font-size: 10px;">
      <div class="row">
        <span>INVOICE: <b>${order.order_number}</b></span>
        <span>${order.order_type.toUpperCase()}</span>
      </div>
      <div class="row">
        <span>DATE: ${formattedDate}</span>
      </div>
      ${
        order.table
          ? `<div class="row bold">
               <span>${tableDisplay}</span>
               <span>${sectionDisplay}</span>
             </div>`
          : ''
      }
      ${
        guestPhone
          ? `<div class="row">
               <span>GUEST: ${guestName}</span>
               <span>${guestPhone}</span>
             </div>`
          : ''
      }
    </div>

    <div class="divider"></div>

    <!-- Itemized List Table -->
    <div class="row table-head" style="font-size: 11px;">
      <span style="width: 50%;">ITEM</span>
      <span style="width: 15%; text-align: center;">QTY</span>
      <span style="width: 15%; text-align: right;">RATE</span>
      <span style="width: 20%; text-align: right;">AMT</span>
    </div>

    ${items
      .map((item) => {
        const itemAmt = (item.subtotal || item.unit_price * item.quantity).toFixed(2);
        return `
          <div class="item-row" style="font-size: 11px;">
            <div class="row">
              <span style="width: 50%; font-weight: bold;">
                ${item.item_name} ${item.variant_name ? `(${item.variant_name})` : ''}
              </span>
              <span style="width: 15%; text-align: center; font-weight: bold;">x${item.quantity}</span>
              <span style="width: 15%; text-align: right;">₹${item.unit_price.toFixed(0)}</span>
              <span style="width: 20%; text-align: right; font-weight: bold;">₹${itemAmt}</span>
            </div>
            ${item.special_instructions ? `<div class="notes" style="font-size: 10px;">* ${item.special_instructions}</div>` : ''}
          </div>
        `;
      })
      .join('')}

    <div class="divider"></div>

    <!-- Financial Totals -->
    <div style="font-size: 11px;">
      <div class="row">
        <span>Total Items / Qty:</span>
        <span>${items.length} / ${totalItemCount}</span>
      </div>
      <div class="row">
        <span>Subtotal:</span>
        <span class="bold">${formatCurrency(order.subtotal || 0)}</span>
      </div>
      ${
        order.discount_amount > 0
          ? `<div class="row">
               <span>Discount:</span>
               <span>-${formatCurrency(order.discount_amount)}</span>
             </div>`
          : ''
      }
      ${
        order.cgst_amount > 0
          ? `<div class="row">
               <span>CGST (${settings.default_cgst_rate || 2.5}%):</span>
               <span>${formatCurrency(order.cgst_amount)}</span>
             </div>`
          : ''
      }
      ${
        order.sgst_amount > 0
          ? `<div class="row">
               <span>SGST (${settings.default_sgst_rate || 2.5}%):</span>
               <span>${formatCurrency(order.sgst_amount)}</span>
             </div>`
          : ''
      }
      ${
        order.round_off !== 0 && order.round_off !== undefined
          ? `<div class="row">
               <span>Round Off:</span>
               <span>${order.round_off > 0 ? '+' : ''}${order.round_off.toFixed(2)}</span>
             </div>`
          : ''
      }
    </div>

    <!-- Grand Total -->
    <div class="row grand-total">
      <span>NET TOTAL:</span>
      <span>${formatCurrency(order.total_amount)}</span>
    </div>

    <div class="center" style="font-size: 10px; margin: 3px 0;">
      <b>STATUS: ${order.payment_status === 'paid' ? 'PAID & SETTLED' : 'UNPAID / ESTIMATE'}</b>
    </div>

    <div class="divider"></div>

    <!-- Footer Message -->
    <div class="center" style="font-size: 10px; margin-top: 4px;">
      <div>${settings.invoice_footer_message || 'Thank you for visiting! Please visit us again.'}</div>
      <div style="font-size: 9px; margin-top: 2px; color: #333;">*** GST Invoice Generated Concurrency-Safe ***</div>
    </div>
  `;
}

/**
 * Generate Clean 80mm/58mm Thermal HTML for Kitchen KOT (Kitchen Station)
 */
export function generateKitchenKotHtml({
  order,
  settings,
}: {
  order: Order;
  settings: CafeSettings;
}): string {
  const items = order.items || [];
  const totalItemsCount = items.reduce((s, i) => s + (i.quantity || 1), 0);
  const orderTime = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const orderDate = new Date(order.created_at).toLocaleDateString('en-IN');
  const tableLabel = order.table?.table_number || (order.order_type === 'dine_in' ? 'Walk-in Table' : order.order_type.toUpperCase());
  const sectionLabel = order.table?.section_name || 'Dine-In';

  return `
    <div class="center bold" style="font-size: 16px;">*** KITCHEN ORDER TICKET ***</div>
    <div class="center bold" style="font-size: 11px;">[ KITCHEN STATION / રસોડું ]</div>
    <div class="divider"></div>

    <div class="center">
      <span class="kot-badge">${order.kot_number || 'KOT'}</span>
    </div>

    <div class="center table-badge">
      TABLE: ${tableLabel} ${sectionLabel ? `(${sectionLabel})` : ''}
    </div>

    <div class="row" style="font-size: 11px;">
      <span>Order Ref: <b>#${order.order_number}</b></span>
      <span>${orderTime}</span>
    </div>
    <div class="row" style="font-size: 11px;">
      <span>Type: <b>${order.order_type.toUpperCase()}</b></span>
      <span>Date: <b>${orderDate}</b></span>
    </div>
    <div class="row" style="font-size: 11px;">
      <span>Station: <b>${settings.kitchen_printer_name || 'Kitchen Line'}</b></span>
      <span>Server: <b>POS</b></span>
    </div>

    <div class="double-divider"></div>

    <div class="row table-head" style="font-size: 12px;">
      <span style="width: 75%;">ITEM NAME & PREP</span>
      <span style="width: 25%; text-align: right;">QTY</span>
    </div>

    ${items
      .map(
        (it: OrderItem) => `
        <div class="item-row">
          <div class="row">
            <span style="width: 75%; font-weight: 900; font-size: 14px;">
              ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
            </span>
            <span style="width: 25%; text-align: right; font-weight: 900; font-size: 17px;">
              x${it.quantity}
            </span>
          </div>
          ${it.special_instructions ? `<div class="notes" style="background:#eee; padding:2px;">*** NOTE: ${it.special_instructions} ***</div>` : ''}
        </div>
      `
      )
      .join('')}

    <div class="divider"></div>

    ${
      order.notes
        ? `<div style="margin: 4px 0; font-size: 12px; font-weight: bold; background: #eee; padding: 3px;">
             SPECIAL TABLE INSTRUCTIONS: ${order.notes}
           </div>`
        : ''
    }

    <div class="row bold" style="font-size: 13px;">
      <span>TOTAL FOOD ITEMS:</span>
      <span>${totalItemsCount}</span>
    </div>

    <div class="double-divider"></div>
    <div class="center bold" style="font-size: 11px; margin-top: 6px;">
      --- DISPATCH TO KITCHEN LINE ---
    </div>
  `;
}

/**
 * Generate Clean 80mm/58mm Thermal HTML for Cashier KOT (Counter Copy)
 */
export function generateCashierKotHtml({
  order,
  settings,
}: {
  order: Order;
  settings: CafeSettings;
}): string {
  const items = order.items || [];
  const orderTime = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const tableLabel = order.table?.table_number || (order.order_type === 'dine_in' ? 'Walk-in' : order.order_type.toUpperCase());

  return `
    <div class="center bold" style="font-size: 14px;">${settings.cafe_name || 'PIE CAFE'}</div>
    <div class="center bold" style="font-size: 11px;">*** COUNTER / CASHIER AUDIT COPY ***</div>
    <div class="center" style="font-size: 10px;">[ STATION: CASHIER PRINTER ]</div>
    <div class="divider"></div>

    <div class="row" style="font-size: 11px;">
      <span>KOT Ticket: <b>${order.kot_number || 'KOT'}</b></span>
      <span>Ref: <b>#${order.order_number}</b></span>
    </div>
    <div class="row" style="font-size: 11px;">
      <span>Table: <b>${tableLabel}</b></span>
      <span>Type: <b>${order.order_type.toUpperCase()}</b></span>
    </div>
    <div class="row" style="font-size: 11px;">
      <span>Guest: <b>${order.customer?.name || 'Walk-in'}</b></span>
      <span>${orderTime}</span>
    </div>

    <div class="double-divider"></div>

    <div class="row table-head" style="font-size: 11px;">
      <span style="width: 50%;">ITEM</span>
      <span style="width: 15%; text-align: center;">QTY</span>
      <span style="width: 15%; text-align: right;">RATE</span>
      <span style="width: 20%; text-align: right;">AMT</span>
    </div>

    ${items
      .map(
        (it: OrderItem) => `
        <div class="item-row" style="font-size: 11px;">
          <div class="row">
            <span style="width: 50%; font-weight: bold;">
              ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
            </span>
            <span style="width: 15%; text-align: center; font-weight: bold;">x${it.quantity}</span>
            <span style="width: 15%; text-align: right;">₹${it.unit_price?.toFixed(0) || '0'}</span>
            <span style="width: 20%; text-align: right; font-weight: bold;">₹${(it.subtotal || it.unit_price * it.quantity).toFixed(0)}</span>
          </div>
          ${it.special_instructions ? `<div class="notes" style="font-size: 10px;">Note: ${it.special_instructions}</div>` : ''}
        </div>
      `
      )
      .join('')}

    <div class="divider"></div>

    <div class="row" style="font-size: 11px;">
      <span>Subtotal:</span>
      <span>${formatCurrency(order.subtotal || 0)}</span>
    </div>
    ${
      order.tax_amount
        ? `<div class="row" style="font-size: 11px;">
             <span>Taxes (GST):</span>
             <span>${formatCurrency(order.tax_amount)}</span>
           </div>`
        : ''
    }
    <div class="row bold" style="font-size: 13px; margin-top: 4px; border-top: 1px dashed #000; padding-top: 3px;">
      <span>ESTIMATED TOTAL:</span>
      <span>${formatCurrency(order.total_amount)}</span>
    </div>

    <div class="double-divider"></div>
    <div class="center" style="font-size: 10px;">
      * Hold this counter slip to tally final settlement *
    </div>
  `;
}

