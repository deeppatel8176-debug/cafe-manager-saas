import { Order, OrderItem, CafeSettings, Category } from '@/types';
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
              size: ${paperSize};
              margin: 0 !important;
            }
            @media print {
              @page {
                size: ${paperSize};
                margin: 0 !important;
              }
              html {
                margin: 0 !important;
                padding: 0 !important;
                width: ${paperSize} !important;
                max-width: ${paperSize} !important;
                background: #ffffff !important;
                color: #000000 !important;
              }
              body {
                margin: 0 auto !important;
                padding: 2mm 1mm 4mm 1mm !important;
                width: ${contentWidth} !important;
                max-width: ${contentWidth} !important;
                background: #ffffff !important;
                color: #000000 !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                overflow: hidden !important;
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
              padding: 2mm 1mm 6mm 1mm;
              font-size: 12px;
              line-height: 1.35;
              color: #000000;
              background: #ffffff;
            }
            .center { text-align: center; }
            .left { text-align: left; }
            .right { text-align: right; }
            .bold { font-weight: 900; }
            .divider { border-top: 1px dashed #000; margin: 8px 0; }
            .double-divider { border-top: 2px dashed #000; margin: 10px 0; }
            .solid-divider { border-top: 1px solid #000; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; align-items: flex-start; margin: 3px 0; }
            .table-head { font-weight: 900; border-bottom: 1px solid #000; padding-bottom: 5px; margin-bottom: 6px; }
            .item-row { padding: 4px 0; line-height: 1.35; }
            .notes { font-size: 11px; font-weight: bold; margin-left: 6px; margin-top: 2px; }
            .kot-badge {
              font-size: 26px;
              font-weight: 900;
              border: 3px solid #000;
              padding: 4px 16px;
              display: inline-block;
              margin: 4px 0;
            }
            .table-badge {
              font-size: 18px;
              font-weight: 900;
              margin: 4px 0;
            }
            .grand-total {
              font-size: 16px;
              font-weight: 900;
              padding: 7px 0;
              border-top: 2px solid #000;
              border-bottom: 2px solid #000;
              margin: 10px 0;
              line-height: 1.3;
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
               <span>CGST (${settings.default_cgst_rate || 2.5}%):</span>
               <span>${formatCurrency(order.cgst_amount)}</span>
             </div>`
          : ''
      }
      ${
        order.sgst_amount > 0
          ? `<div class="row" style="padding: 1px 0;">
               <span>SGST (${settings.default_sgst_rate || 2.5}%):</span>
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
 * Coffee/brews/mocktails are handled at the Cashier Counter.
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
  // Filter ONLY kitchen items (sandwich, pizza, kitchen food)
  const kitchenItems = allItems.filter((it) => isKitchenFoodItem(it, menuItems, categories));

  const orderTime = new Date(order.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const tableLabel = order.table?.table_number
    ? `TABLE: ${order.table.table_number}`
    : (order.order_type === 'dine_in' ? 'WALK-IN TABLE' : order.order_type.toUpperCase());
  const sectionLabel = order.table?.section_name || '';

  // If order has no food items (beverages only)
  if (kitchenItems.length === 0) {
    return `
      <div class="center" style="margin-top: 4px; margin-bottom: 4px;">
        <span class="kot-badge">${order.kot_number || 'KOT'}</span>
      </div>
      <div class="center table-badge">
        ${tableLabel} ${sectionLabel ? `(${sectionLabel})` : ''}
      </div>
      <div class="center" style="font-size: 11px; font-weight: bold; margin-bottom: 6px;">
        ${orderTime}
      </div>
      <div style="border-top: 2px solid #000; margin: 6px 0;"></div>
      <div class="center bold" style="font-size: 13px; padding: 12px 0;">
        ☕ ALL BEVERAGE ORDER<br/>
        <span style="font-size: 11px; font-weight: normal; color: #444;">
          Prepared at Cashier Counter Bar • No Kitchen Prep
        </span>
      </div>
      <div style="border-top: 2px solid #000; margin-top: 6px;"></div>
    `;
  }

  return `
    <!-- Prominent KOT Number Box -->
    <div class="center" style="margin-top: 4px; margin-bottom: 4px;">
      <span class="kot-badge">${order.kot_number || 'KOT'}</span>
    </div>

    <!-- Table Number & Time -->
    <div class="center table-badge">
      ${tableLabel} ${sectionLabel ? `(${sectionLabel})` : ''}
    </div>
    <div class="center" style="font-size: 11px; font-weight: bold; margin-bottom: 6px;">
      ${orderTime}
    </div>

    <div style="border-top: 2px solid #000; margin: 6px 0 8px 0;"></div>

    <!-- Kitchen Food Items Only (Sandwich, etc.) -->
    ${kitchenItems
      .map(
        (it: OrderItem) => `
        <div style="padding: 6px 0; border-bottom: 1px dashed #777;">
          <div class="row" style="align-items: flex-start;">
            <span style="width: 75%; font-weight: 900; font-size: 15px; line-height: 1.3;">
              ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
            </span>
            <span style="width: 25%; text-align: right; font-weight: 900; font-size: 20px; font-family: monospace;">
              x${it.quantity}
            </span>
          </div>
          ${it.special_instructions ? `<div class="notes" style="background:#eee; padding:2px 5px; margin-top: 3px;">NOTE: ${it.special_instructions}</div>` : ''}
        </div>
      `
      )
      .join('')}

    ${
      order.notes
        ? `<div style="margin-top: 8px; font-size: 12px; font-weight: bold; background: #eee; padding: 4px 6px;">
             NOTE: ${order.notes}
           </div>`
        : ''
    }

    <div style="border-top: 2px solid #000; margin-top: 8px;"></div>
  `;
}

/**
 * Direct 1-Click Category-Wise Thermal KOT Print:
 * Formats Kitchen food items for Kitchen KOT, and Bar beverages (coffee, mocktails)
 * + complete counter record for Cashier KOT, and dispatches directly to thermal print
 * without showing any intermediate preview popup modal.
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
  const kitchenHtml = generateKitchenKotHtml({ order, settings, menuItems, categories });
  const cashierHtml = generateCashierKotHtml({ order, settings, menuItems, categories });

  const combinedHtml = `
    ${kitchenHtml}
    <div style="margin: 14px 0; border-top: 2px dashed #000; text-align: center; font-weight: 900; font-size: 11px; padding: 6px 0;">
      ========================================<br/>
      ✂️ CUT HERE / કાઉન્ટર કોપી (CASHIER SLIP)<br/>
      ========================================
    </div>
    ${cashierHtml}
  `;

  return printThermalDocument({
    html: combinedHtml,
    title: `KOT - ${order.kot_number || 'Ticket'}`,
    rollWidthMm: rollWidth,
  });
}

/**
 * Generate Clean 80mm/58mm Thermal HTML for Cashier KOT (Counter Copy & Barista Station)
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
  const tableLabel = order.table?.table_number
    ? `TABLE: ${order.table.table_number}`
    : (order.order_type === 'dine_in' ? 'WALK-IN TABLE' : order.order_type.toUpperCase());
  const sectionLabel = order.table?.section_name || '';

  const beverageItems = items.filter((it) => isBeverageItem(it, menuItems, categories));
  const kitchenItems = items.filter((it) => isKitchenFoodItem(it, menuItems, categories));

  return `
    <div class="center bold" style="font-size: 14px; text-transform: uppercase;">
      ${settings.cafe_name || 'PIE CAFE'}
    </div>
    <div class="center bold" style="font-size: 11px; margin-top: 2px;">
      *** COMPLETE ORDER KOT (BAR & COUNTER) ***
    </div>

    <!-- Prominent KOT Box -->
    <div class="center" style="margin: 6px 0;">
      <span class="kot-badge">${order.kot_number || 'KOT'}</span>
    </div>

    <div class="center table-badge">
      ${tableLabel} ${sectionLabel ? `(${sectionLabel})` : ''}
    </div>
    <div class="center" style="font-size: 11px; font-weight: bold; margin-bottom: 6px;">
      Time: ${orderTime} • Order #${order.order_number}
    </div>

    <div style="border-top: 2px solid #000; margin: 6px 0;"></div>

    ${
      beverageItems.length > 0
        ? `
        <!-- Section 1: Brews, Coffee & Mocktails (Counter Bar) -->
        <div style="background: #f0f0f0; padding: 4px 6px; font-size: 11px; font-weight: 900; margin-bottom: 4px; border: 1px solid #000;">
          ☕ BARISTA / CASHIER BAR (BREWS & MOCKTAILS)
        </div>
        ${beverageItems
          .map(
            (it) => `
            <div style="padding: 5px 0; border-bottom: 1px dashed #777;">
              <div class="row" style="align-items: flex-start;">
                <span style="width: 75%; font-weight: 900; font-size: 14px; line-height: 1.3;">
                  ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
                </span>
                <span style="width: 25%; text-align: right; font-weight: 900; font-size: 18px; font-family: monospace;">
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
        <div style="background: #f0f0f0; padding: 4px 6px; font-size: 11px; font-weight: 900; margin-top: 8px; margin-bottom: 4px; border: 1px solid #000;">
          🥪 KITCHEN FOOD (SANDWICHES & FOOD PREP)
        </div>
        ${kitchenItems
          .map(
            (it) => `
            <div style="padding: 5px 0; border-bottom: 1px dashed #777;">
              <div class="row" style="align-items: flex-start;">
                <span style="width: 75%; font-weight: 900; font-size: 14px; line-height: 1.3;">
                  ${it.item_name} ${it.variant_name ? `(${it.variant_name})` : ''}
                </span>
                <span style="width: 25%; text-align: right; font-weight: 900; font-size: 18px; font-family: monospace;">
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
        ? `<div style="margin-top: 8px; font-size: 11px; font-weight: bold; background: #eee; padding: 4px 6px;">
             NOTE: ${order.notes}
           </div>`
        : ''
    }

    <div style="border-top: 2px solid #000; margin-top: 8px; padding-top: 4px;"></div>
    <div class="row bold" style="font-size: 12px;">
      <span>Total Items:</span>
      <span>${items.length} items (${items.reduce((s, i) => s + (i.quantity || 1), 0)} qty)</span>
    </div>
    <div class="row bold" style="font-size: 12px; margin-top: 2px;">
      <span>Estimated Total:</span>
      <span>${formatCurrency(order.total_amount)}</span>
    </div>
    <div style="border-top: 1px dashed #000; margin-top: 6px;"></div>
  `;
}

