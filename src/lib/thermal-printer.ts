import { Order, OrderItem, CafeSettings, Category } from '@/types';
import { formatCurrency, formatDateTime } from './utils';

export interface PrintThermalOptions {
  html: string;
  title?: string;
  rollWidthMm?: number; // 80 or 58
}

/**
 * Universal POS Thermal Printer Function using an isolated invisible iframe.
 * Configured specifically for continuous thermal rolls (80mm & 58mm).
 * Strips default browser headers (URL, title, timestamp, page numbers) by strictly
 * using `@page { margin: 0; size: auto; }` without invalid `!important` modifiers.
 */
export function printThermalDocument({ html, title = 'Thermal Receipt', rollWidthMm = 80 }: PrintThermalOptions): Promise<void> {
  return new Promise((resolve) => {
    // Remove existing print iframe if any
    const existingIframe = document.getElementById('thermal-pos-print-iframe');
    if (existingIframe) {
      existingIframe.remove();
    }

    const paperSize = rollWidthMm === 58 ? '58mm' : '80mm';
    const baseFontSize = rollWidthMm === 58 ? '11px' : '12px';

    const iframe = document.createElement('iframe');
    iframe.id = 'thermal-pos-print-iframe';
    // Position completely off-screen, giving it actual paper dimensions so Chrome computes media queries properly
    iframe.style.position = 'fixed';
    iframe.style.top = '-9999px';
    iframe.style.left = '-9999px';
    iframe.style.width = paperSize;
    iframe.style.height = '1000px';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';

    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      // Fallback to window print
      window.print();
      resolve();
      return;
    }

    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${title}</title>
          <style>
            /* 
             * CRITICAL THERMAL RECEIPT PRINT RULES:
             * 1. No "!important" inside @page (invalid in Blink/Chrome - causes Chrome to discard rule and show headers/footers)
             * 2. "size: auto" avoids fixed-height square page breaks (which caused 80mm square multi-page splitting)
             * 3. "margin: 0" strips browser URL, timestamp, title, and page numbering
             */
            @page {
              margin: 0;
              size: ${paperSize} auto;
            }
            @media print {
              @page {
                margin: 0;
                size: ${paperSize} auto;
              }
              *, *:before, *:after {
                box-sizing: border-box !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              html, body {
                margin: 0 !important;
                padding: 0 !important;
                width: 100% !important;
                background: #ffffff !important;
                color: #000000 !important;
              }
              .ticket-container {
                width: 100% !important;
                max-width: ${paperSize} !important;
                margin: 0 !important;
                padding: 1mm 2mm 6mm 2mm !important;
                box-sizing: border-box !important;
                page-break-inside: avoid !important;
                break-inside: avoid !important;
                page-break-after: avoid !important;
                break-after: avoid !important;
              }
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, monospace;
              margin: 0;
              padding: 0;
              width: 100%;
              max-width: ${paperSize};
              background: #ffffff;
              color: #000000;
              font-size: ${baseFontSize};
              line-height: 1.35;
            }
            .ticket-container {
              width: 100%;
              max-width: ${paperSize};
              margin: 0;
              padding: 1mm 2mm 6mm 2mm;
              box-sizing: border-box;
            }
            .center { text-align: center; }
            .left { text-align: left; }
            .right { text-align: right; }
            .bold { font-weight: 900; }
            .divider { border-top: 1px dashed #000; margin: 6px 0; }
            .double-divider { border-top: 2px dashed #000; margin: 8px 0; }
            .solid-divider { border-top: 1px solid #000; margin: 6px 0; }
            .row { display: flex; justify-content: space-between; align-items: flex-start; margin: 3px 0; }
            .table-head { font-weight: 900; border-bottom: 1px solid #000; padding-bottom: 4px; margin-bottom: 5px; }
            .item-row { padding: 3px 0; line-height: 1.35; }
            .notes { font-size: 10px; font-weight: bold; margin-top: 2px; }
            .kot-badge {
              font-size: 24px;
              font-weight: 900;
              border: 2px solid #000;
              padding: 3px 14px;
              display: inline-block;
              margin: 3px 0;
              letter-spacing: 1px;
            }
            .table-badge {
              font-size: 16px;
              font-weight: 900;
              margin: 3px 0;
            }
            .grand-total {
              font-size: 15px;
              font-weight: 900;
              padding: 6px 0;
              border-top: 2px solid #000;
              border-bottom: 2px solid #000;
              margin: 8px 0;
              line-height: 1.3;
            }
            .logo-img {
              max-height: 48px;
              max-width: 68px;
              display: block;
              margin: 0 auto 4px auto;
              filter: grayscale(100%) contrast(150%);
            }
          </style>
        </head>
        <body>
          <div class="ticket-container">
            ${html}
          </div>
        </body>
      </html>
    `;

    doc.open();
    doc.write(fullHtml);
    doc.close();

    const runPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error('Error triggering iframe print:', err);
        window.print();
      } finally {
        setTimeout(() => {
          try {
            iframe.remove();
          } catch (_) {}
          resolve();
        }, 1500);
      }
    };

    // Allow styles & DOM to complete layout before opening print dialog
    setTimeout(runPrint, 250);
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

    <div style="padding-bottom: 6px; margin-bottom: 6px; border-bottom: 1px solid #000;">
      ${items
        .map((item) => {
          const itemAmt = (item.subtotal || item.unit_price * item.quantity).toFixed(2);
          return `
            <div class="item-row" style="font-size: 11px; padding: 4px 0;">
              <div class="row">
                <span style="width: 50%; font-weight: bold;">
                  ${item.item_name} ${item.variant_name ? `(${item.variant_name})` : ''}
                </span>
                <span style="width: 15%; text-align: center; font-weight: bold;">x${item.quantity}</span>
                <span style="width: 15%; text-align: right;">₹${item.unit_price.toFixed(0)}</span>
                <span style="width: 20%; text-align: right; font-weight: bold;">₹${itemAmt}</span>
              </div>
              ${item.special_instructions ? `<div class="notes" style="font-size: 10px; margin-top: 2px;">* ${item.special_instructions}</div>` : ''}
            </div>
          `;
        })
        .join('')}
    </div>

    <!-- Financial Totals -->
    <div style="font-size: 11px; line-height: 1.45;">
      <div class="row" style="padding: 1px 0;">
        <span>Total Items / Qty:</span>
        <span>${items.length} / ${totalItemCount}</span>
      </div>
      <div class="row" style="padding: 1px 0;">
        <span>Subtotal:</span>
        <span class="bold">${formatCurrency(order.subtotal || 0)}</span>
      </div>
      ${
        order.discount_amount > 0
          ? `<div class="row" style="padding: 1px 0;">
               <span>Discount:</span>
               <span>-${formatCurrency(order.discount_amount)}</span>
             </div>`
          : ''
      }
      ${
        order.cgst_amount > 0
          ? `<div class="row" style="padding: 1px 0;">
               <span>CGST (${settings.default_cgst_rate ?? 2.5}%):</span>
               <span>${formatCurrency(order.cgst_amount)}</span>
             </div>`
          : ''
      }
      ${
        order.sgst_amount > 0
          ? `<div class="row" style="padding: 1px 0;">
               <span>SGST (${settings.default_sgst_rate ?? 2.5}%):</span>
               <span>${formatCurrency(order.sgst_amount)}</span>
             </div>`
          : ''
      }
      ${
        order.round_off !== 0 && order.round_off !== undefined
          ? `<div class="row" style="padding: 1px 0;">
               <span>Round Off:</span>
               <span>${order.round_off > 0 ? '+' : ''}${order.round_off.toFixed(2)}</span>
             </div>`
          : ''
      }
    </div>

    <!-- Grand Total with Safe Vertical Margins -->
    <div class="row grand-total">
      <span>NET TOTAL:</span>
      <span>${formatCurrency(order.total_amount)}</span>
    </div>

    <div class="center" style="font-size: 10px; margin: 4px 0;">
      <b>STATUS: ${order.payment_status === 'paid' ? 'PAID & SETTLED' : 'UNPAID / ESTIMATE'}</b>
    </div>

    <div class="divider"></div>

    <!-- Footer Message -->
    <div class="center" style="font-size: 10px; margin-top: 6px;">
      <div>${settings.invoice_footer_message || 'Thank you for visiting! Please visit us again.'}</div>
      <div style="font-size: 9px; margin-top: 2px; color: #333;">*** GST Invoice Generated Concurrency-Safe ***</div>
    </div>
  `;
}

/**
 * Helper to identify beverage items (coffee, brew, mocktails, tea, shakes, drinks)
 * prepared at the Cashier / Barista Counter vs Kitchen food items (sandwiches, etc.)
 * Priority: 1) category.is_beverage flag, 2) menuItem.is_beverage flag, 3) keyword fallback
 */
export function isBeverageItem(
  item: OrderItem,
  menuItems?: any[],
  categories?: Category[]
): boolean {
  if (menuItems && menuItems.length > 0) {
    const found = menuItems.find(
      (m) => m.id === item.menu_item_id || m.name?.toLowerCase() === item.item_name?.toLowerCase()
    );
    if (found) {
      // Priority 1: check category-level is_beverage flag
      if (categories && categories.length > 0 && found.category_id) {
        const cat = categories.find((c) => c.id === found.category_id);
        if (cat && typeof cat.is_beverage === 'boolean') {
          return cat.is_beverage;
        }
      }
      // Priority 2: item-level is_beverage flag
      if (typeof found.is_beverage === 'boolean') {
        return found.is_beverage;
      }
      // Priority 3: category name keyword check (legacy)
      if (found.category?.name) {
        const cat = found.category.name.toLowerCase();
        if (
          cat.includes('coffee') ||
          cat.includes('brew') ||
          cat.includes('mocktail') ||
          cat.includes('beverage') ||
          cat.includes('tea') ||
          cat.includes('drink') ||
          cat.includes('shake') ||
          cat.includes('cooler') ||
          cat.includes('juice') ||
          cat.includes('bar')
        ) {
          return true;
        }
      }
    }
  }

  // Fallback keyword detection by item name
  const name = (item.item_name || '').toLowerCase();
  const beverageKeywords = [
    'coffee',
    'brew',
    'mocktail',
    'cold brew',
    'latte',
    'cappuccino',
    'espresso',
    'americano',
    'frappe',
    'mocha',
    'tea',
    'chai',
    'shake',
    'mojito',
    'cooler',
    'lemonade',
    'soda',
    'juice',
    'smoothie',
    'beverage',
    'water',
    'tonic',
    'iced tea',
    'ice tea',
    'matcha',
    'cortado',
    'flat white',
    'affogato',
  ];

  return beverageKeywords.some((keyword) => name.includes(keyword));
}

export function isKitchenFoodItem(item: OrderItem, menuItems?: any[], categories?: Category[]): boolean {
  return !isBeverageItem(item, menuItems, categories);
}

/**
 * Generate Clean 80mm/58mm Thermal HTML for Kitchen KOT (Kitchen Station)
 * Prints ONLY Kitchen food items (sandwiches, hot kitchen prep, etc.).
 * Coffee/brews/mocktails are handled at the Barista / Bar Counter.
 */
export function generateKitchenKotHtml({
  order,
  settings,
  menuItems,
  categories,
}: {
  order: Order;
  settings: CafeSettings;
  menuItems?: any[];
  categories?: Category[];
}): string {
  const allItems = order.items || [];
  // Filter ONLY kitchen food items (sandwich, pizza, kitchen food)
  const kitchenItems = allItems.filter((it) => isKitchenFoodItem(it, menuItems, categories));

  const orderTime = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = new Date(order.created_at).toLocaleDateString([], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const tableNumber = order.table?.table_number
    ? `TABLE: ${order.table.table_number}`
    : (order.order_type === 'dine_in' ? 'WALK-IN TABLE' : order.order_type.toUpperCase());
  const sectionName = order.table?.section_name || '';
  const totalQty = kitchenItems.reduce((sum, item) => sum + (item.quantity || 1), 0);

  // If order has no food items (beverages only)
  if (kitchenItems.length === 0) {
    return `
      <div class="center bold" style="font-size: 15px; text-transform: uppercase;">
        ${settings.cafe_name || 'CafeSync'}
      </div>
      <div class="center bold" style="font-size: 11px; margin: 3px 0; padding: 2px 0; background: #000; color: #fff; white-space: nowrap;">
        KITCHEN ORDER TICKET
      </div>
      <div class="center" style="margin: 4px 0;">
        <span class="kot-badge">${order.kot_number || 'KOT'}</span>
      </div>
      <div class="center bold" style="font-size: 19px; margin: 2px 0;">
        ${tableNumber}
      </div>
      ${sectionName ? `<div class="center bold" style="font-size: 11px; text-transform: uppercase; margin-bottom: 2px;">[ ${sectionName} ]</div>` : ''}
      <div class="row bold" style="font-size: 11px; border-bottom: 2px solid #000; padding-bottom: 3px; white-space: nowrap;">
        <span>Date: ${formattedDate}</span>
        <span>Time: ${orderTime}</span>
      </div>
      <div class="center bold" style="font-size: 13px; padding: 10px 0;">
        ☕ ALL BEVERAGE ORDER<br/>
        <span style="font-size: 10px; font-weight: normal; color: #444;">
          Prepared at Barista Counter • No Kitchen Prep
        </span>
      </div>
      <div style="border-top: 2px solid #000; margin-top: 4px;"></div>
    `;
  }

  return `
    <!-- Cafe Header -->
    <div class="center bold" style="font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">
      ${settings.cafe_name || 'CAFESYNC MANAGER'}
    </div>
    <div class="center bold" style="font-size: 12px; margin: 3px 0 4px 0; padding: 3px 0; background: #000; color: #fff; letter-spacing: 1px; white-space: nowrap;">
      KITCHEN ORDER TICKET
    </div>

    <!-- Prominent KOT Number Box -->
    <div class="center" style="margin: 4px 0;">
      <span class="kot-badge">${order.kot_number || 'KOT'}</span>
    </div>

    <!-- Big Table Number & Clean Section Tag -->
    <div class="center bold" style="font-size: 20px; letter-spacing: 0.5px; margin: 2px 0 1px 0; line-height: 1.2;">
      ${tableNumber}
    </div>
    ${sectionName ? `<div class="center bold" style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">[ ${sectionName} ]</div>` : ''}

    <!-- Single Line Date & Time -->
    <div class="row bold" style="font-size: 11px; margin-top: 3px; border-bottom: 2px solid #000; padding-bottom: 3px; white-space: nowrap;">
      <span>Date: ${formattedDate}</span>
      <span>Time: ${orderTime}</span>
    </div>

    <!-- Kitchen Food Items List -->
    <div style="margin-top: 4px;">
      ${kitchenItems
        .map(
          (it: OrderItem) => `
          <div style="padding: 5px 0; border-bottom: 1px dashed #000;">
            <div class="row" style="align-items: center;">
              <span style="flex: 1; font-weight: 900; font-size: 15px; line-height: 1.2; word-break: break-word;">
                ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
              </span>
              <span style="min-width: 44px; text-align: right; font-weight: 900; font-size: 20px; white-space: nowrap; margin-left: 8px;">
                x${it.quantity}
              </span>
            </div>
            ${it.special_instructions ? `<div class="notes" style="font-size: 11px; font-weight: bold; background: #eee; padding: 2px 4px; margin-top: 3px;">⚠️ NOTE: ${it.special_instructions}</div>` : ''}
          </div>
        `
        )
        .join('')}
    </div>

    ${
      order.notes
        ? `<div style="margin-top: 6px; font-size: 11px; font-weight: bold; border: 1px solid #000; padding: 3px 5px;">
             ORDER NOTE: ${order.notes}
           </div>`
        : ''
    }

    <!-- Single Line Total Items Summary -->
    <div style="border-top: 2px solid #000; margin-top: 6px; padding-top: 4px;">
      <div class="row bold" style="font-size: 13px; white-space: nowrap;">
        <span>TOTAL ITEMS:</span>
        <span style="font-size: 14px;">${kitchenItems.length} (${totalQty} Qty)</span>
      </div>
    </div>

    <div class="center bold" style="font-size: 10px; margin-top: 6px; letter-spacing: 0.5px;">
      *** KITCHEN STATION COPY ***
    </div>
  `;
}

/**
 * Generate Clean 80mm/58mm Thermal HTML for Barista / Bar KOT (BOT)
 * Prints ONLY Beverage / Brew items (Coffee, Mocktails, Cold Brews, Shakes, Teas).
 */
export function generateBarKotHtml({
  order,
  settings,
  menuItems,
  categories,
}: {
  order: Order;
  settings: CafeSettings;
  menuItems?: any[];
  categories?: Category[];
}): string {
  const allItems = order.items || [];
  const barItems = allItems.filter((it) => isBeverageItem(it, menuItems, categories));

  const orderTime = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = new Date(order.created_at).toLocaleDateString([], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const tableNumber = order.table?.table_number
    ? `TABLE: ${order.table.table_number}`
    : (order.order_type === 'dine_in' ? 'WALK-IN TABLE' : order.order_type.toUpperCase());
  const sectionName = order.table?.section_name || '';
  const totalQty = barItems.reduce((sum, item) => sum + (item.quantity || 1), 0);

  if (barItems.length === 0) {
    return `
      <div class="center bold" style="font-size: 15px; text-transform: uppercase;">
        ${settings.cafe_name || 'CafeSync'}
      </div>
      <div class="center bold" style="font-size: 11px; margin: 3px 0; padding: 2px 0; background: #000; color: #fff; white-space: nowrap;">
        BAR / BEVERAGE TICKET
      </div>
      <div class="center" style="margin: 4px 0;">
        <span class="kot-badge">${order.kot_number || 'BOT'}</span>
      </div>
      <div class="center bold" style="font-size: 19px; margin: 2px 0;">
        ${tableNumber}
      </div>
      ${sectionName ? `<div class="center bold" style="font-size: 11px; text-transform: uppercase; margin-bottom: 2px;">[ ${sectionName} ]</div>` : ''}
      <div class="row bold" style="font-size: 11px; border-bottom: 2px solid #000; padding-bottom: 3px; white-space: nowrap;">
        <span>Date: ${formattedDate}</span>
        <span>Time: ${orderTime}</span>
      </div>
      <div class="center bold" style="font-size: 13px; padding: 10px 0;">
        🥪 ALL FOOD ORDER<br/>
        <span style="font-size: 10px; font-weight: normal; color: #444;">
          Prepared in Kitchen • No Bar Prep
        </span>
      </div>
      <div style="border-top: 2px solid #000; margin-top: 4px;"></div>
    `;
  }

  const botNumber = order.kot_number
    ? (order.kot_number.startsWith('KOT') ? order.kot_number.replace('KOT', 'BOT') : order.kot_number)
    : 'BOT';

  return `
    <!-- Cafe Header -->
    <div class="center bold" style="font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">
      ${settings.cafe_name || 'CAFESYNC MANAGER'}
    </div>
    <div class="center bold" style="font-size: 12px; margin: 3px 0 4px 0; padding: 3px 0; background: #000; color: #fff; letter-spacing: 1px; white-space: nowrap;">
      BAR / BEVERAGE TICKET
    </div>

    <!-- Prominent BOT Number Box -->
    <div class="center" style="margin: 4px 0;">
      <span class="kot-badge">${botNumber}</span>
    </div>

    <!-- Big Table Number & Clean Section Tag -->
    <div class="center bold" style="font-size: 20px; letter-spacing: 0.5px; margin: 2px 0 1px 0; line-height: 1.2;">
      ${tableNumber}
    </div>
    ${sectionName ? `<div class="center bold" style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">[ ${sectionName} ]</div>` : ''}

    <!-- Single Line Date & Time -->
    <div class="row bold" style="font-size: 11px; margin-top: 3px; border-bottom: 2px solid #000; padding-bottom: 3px; white-space: nowrap;">
      <span>Date: ${formattedDate}</span>
      <span>Time: ${orderTime}</span>
    </div>

    <!-- Bar Items List -->
    <div style="margin-top: 4px;">
      ${barItems
        .map(
          (it: OrderItem) => `
          <div style="padding: 5px 0; border-bottom: 1px dashed #000;">
            <div class="row" style="align-items: center;">
              <span style="flex: 1; font-weight: 900; font-size: 15px; line-height: 1.2; word-break: break-word;">
                ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
              </span>
              <span style="min-width: 44px; text-align: right; font-weight: 900; font-size: 20px; white-space: nowrap; margin-left: 8px;">
                x${it.quantity}
              </span>
            </div>
            ${it.special_instructions ? `<div class="notes" style="font-size: 11px; font-weight: bold; background: #eee; padding: 2px 4px; margin-top: 3px;">⚠️ NOTE: ${it.special_instructions}</div>` : ''}
          </div>
        `
        )
        .join('')}
    </div>

    ${
      order.notes
        ? `<div style="margin-top: 6px; font-size: 11px; font-weight: bold; border: 1px solid #000; padding: 3px 5px;">
             ORDER NOTE: ${order.notes}
           </div>`
        : ''
    }

    <!-- Single Line Total Items Summary -->
    <div style="border-top: 2px solid #000; margin-top: 6px; padding-top: 4px;">
      <div class="row bold" style="font-size: 13px; white-space: nowrap;">
        <span>TOTAL ITEMS:</span>
        <span style="font-size: 14px;">${barItems.length} (${totalQty} Qty)</span>
      </div>
    </div>

    <div class="center bold" style="font-size: 10px; margin-top: 6px; letter-spacing: 0.5px;">
      *** BARISTA / COUNTER COPY ***
    </div>
  `;
}

/**
 * Direct 1-Click Category-Wise Thermal KOT Print:
 * Formats Kitchen food items for Kitchen KOT, and Bar beverages (coffee, mocktails)
 * for Barista BOT. If only one category exists, prints ONLY that ticket cleanly!
 * If both exist, prints Kitchen slip, tear line, and Bar slip.
 */
export function printCategoryWiseKot({
  order,
  settings,
  menuItems,
  categories,
}: {
  order: Order;
  settings: CafeSettings;
  menuItems?: any[];
  categories?: Category[];
}): Promise<void> {
  const rollWidth = settings.kitchen_printer_paper_width || settings.thermal_printer_paper_width || 80;
  const items = order.items || [];
  const kitchenItems = items.filter((it) => isKitchenFoodItem(it, menuItems, categories));
  const beverageItems = items.filter((it) => isBeverageItem(it, menuItems, categories));

  let ticketHtml = '';

  if (kitchenItems.length > 0 && beverageItems.length === 0) {
    // 100% Kitchen Food order -> Kitchen KOT only!
    ticketHtml = generateKitchenKotHtml({ order, settings, menuItems, categories });
  } else if (beverageItems.length > 0 && kitchenItems.length === 0) {
    // 100% Bar / Beverage order -> Barista BOT only!
    ticketHtml = generateBarKotHtml({ order, settings, menuItems, categories });
  } else if (kitchenItems.length > 0 && beverageItems.length > 0) {
    // Mixed order (both Kitchen food and Bar beverages):
    // Print Kitchen KOT first, then clear tear-off separator, then Bar BOT!
    const kitchenHtml = generateKitchenKotHtml({ order, settings, menuItems, categories });
    const barHtml = generateBarKotHtml({ order, settings, menuItems, categories });
    ticketHtml = `
      <div style="page-break-inside: avoid; break-inside: avoid;">
        ${kitchenHtml}
      </div>
      <div style="margin: 16px 0; border-top: 2px dashed #000; text-align: center; font-weight: 900; font-size: 11px; padding: 6px 0; letter-spacing: 1px;">
        ✂️ ----------------- TEAR HERE ----------------- ✂️
      </div>
      <div style="page-break-inside: avoid; break-inside: avoid;">
        ${barHtml}
      </div>
    `;
  } else {
    // Fallback if no categorized items
    ticketHtml = generateKitchenKotHtml({ order, settings, menuItems, categories });
  }

  return printThermalDocument({
    html: ticketHtml,
    title: `KOT - ${order.kot_number || 'Ticket'}`,
    rollWidthMm: rollWidth,
  });
}

/**
 * Generate Clean 80mm/58mm Thermal HTML for Cashier KOT (Counter Copy & Complete Audit)
 * Prints COMPLETE KOT (brews, coffee, mocktails prepared at counter + sandwich/food items).
 */
export function generateCashierKotHtml({
  order,
  settings,
  menuItems,
  categories,
}: {
  order: Order;
  settings: CafeSettings;
  menuItems?: any[];
  categories?: Category[];
}): string {
  const items = order.items || [];
  const orderTime = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = new Date(order.created_at).toLocaleDateString([], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const tableNumber = order.table?.table_number
    ? `TABLE: ${order.table.table_number}`
    : (order.order_type === 'dine_in' ? 'WALK-IN TABLE' : order.order_type.toUpperCase());
  const sectionName = order.table?.section_name || '';

  const beverageItems = items.filter((it) => isBeverageItem(it, menuItems, categories));
  const kitchenItems = items.filter((it) => isKitchenFoodItem(it, menuItems, categories));
  const totalQty = items.reduce((s, i) => s + (i.quantity || 1), 0);

  return `
    <div class="center bold" style="font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">
      ${settings.cafe_name || 'CAFESYNC MANAGER'}
    </div>
    <div class="center bold" style="font-size: 12px; margin: 3px 0 4px 0; padding: 3px 0; background: #000; color: #fff; letter-spacing: 1px; white-space: nowrap;">
      COUNTER AUDIT KOT
    </div>

    <!-- Prominent KOT Box -->
    <div class="center" style="margin: 4px 0;">
      <span class="kot-badge">${order.kot_number || 'KOT'}</span>
    </div>

    <div class="center bold" style="font-size: 20px; letter-spacing: 0.5px; margin: 2px 0 1px 0;">
      ${tableNumber}
    </div>
    ${sectionName ? `<div class="center bold" style="font-size: 11px; text-transform: uppercase; margin-bottom: 4px;">[ ${sectionName} ]</div>` : ''}

    <div class="row bold" style="font-size: 11px; margin-top: 3px; border-bottom: 2px solid #000; padding-bottom: 3px; white-space: nowrap;">
      <span>Date: ${formattedDate}</span>
      <span>Time: ${orderTime}</span>
    </div>

    ${
      beverageItems.length > 0
        ? `
        <!-- Section 1: Brews, Coffee & Mocktails (Counter Bar) -->
        <div style="background: #eee; padding: 2px 5px; font-size: 11px; font-weight: 900; margin-top: 5px; border: 1px solid #000; white-space: nowrap;">
          ☕ BARISTA / BAR ITEMS
        </div>
        ${beverageItems
          .map(
            (it) => `
            <div style="padding: 4px 0; border-bottom: 1px dashed #777;">
              <div class="row" style="align-items: center;">
                <span style="flex: 1; font-weight: 900; font-size: 14px; line-height: 1.25;">
                  ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
                </span>
                <span style="min-width: 44px; text-align: right; font-weight: 900; font-size: 18px; margin-left: 6px;">
                  x${it.quantity}
                </span>
              </div>
              ${it.special_instructions ? `<div class="notes" style="font-size: 10px; margin-top: 2px;">* ${it.special_instructions}</div>` : ''}
            </div>
          `
          )
          .join('')}
      `
        : ''
    }

    ${
      kitchenItems.length > 0
        ? `
        <!-- Section 2: Kitchen Food Items (Sandwiches, etc.) -->
        <div style="background: #eee; padding: 2px 5px; font-size: 11px; font-weight: 900; margin-top: 5px; border: 1px solid #000; white-space: nowrap;">
          🥪 KITCHEN FOOD ITEMS
        </div>
        ${kitchenItems
          .map(
            (it) => `
            <div style="padding: 4px 0; border-bottom: 1px dashed #777;">
              <div class="row" style="align-items: center;">
                <span style="flex: 1; font-weight: 900; font-size: 14px; line-height: 1.25;">
                  ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
                </span>
                <span style="min-width: 44px; text-align: right; font-weight: 900; font-size: 18px; margin-left: 6px;">
                  x${it.quantity}
                </span>
              </div>
              ${it.special_instructions ? `<div class="notes" style="font-size: 10px; margin-top: 2px;">* ${it.special_instructions}</div>` : ''}
            </div>
          `
          )
          .join('')}
      `
        : ''
    }

    ${
      order.notes
        ? `<div style="margin-top: 6px; font-size: 11px; font-weight: bold; border: 1px solid #000; padding: 3px 5px;">
             NOTE: ${order.notes}
           </div>`
        : ''
    }

    <div style="border-top: 2px solid #000; margin-top: 6px; padding-top: 4px;">
      <div class="row bold" style="font-size: 12px; white-space: nowrap;">
        <span>TOTAL ITEMS:</span>
        <span>${items.length} (${totalQty} Qty)</span>
      </div>
      <div class="row bold" style="font-size: 13px; margin-top: 2px; white-space: nowrap;">
        <span>ESTIMATED TOTAL:</span>
        <span>${formatCurrency(order.total_amount)}</span>
      </div>
    </div>
    <div style="border-top: 1px dashed #000; margin-top: 6px;"></div>
  `;
}

