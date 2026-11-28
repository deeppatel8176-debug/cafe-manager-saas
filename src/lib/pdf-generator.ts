import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Order, CafeSettings } from '@/types';

export interface GeneratePdfOptions {
  elementId?: string;
  order: Order;
  settings: CafeSettings;
  customerName?: string;
  customerPhone?: string;
}

/**
 * Generates an 80mm thermal tax invoice PDF from the receipt element or builds one dynamically
 */
export async function generateInvoicePdf({
  elementId = 'thermal-receipt-print-area',
  order,
  settings,
}: GeneratePdfOptions): Promise<{ pdf: jsPDF; blob: Blob; file: File; filename: string }> {
  const filename = `Invoice-${order.order_number || 'receipt'}.pdf`;
  const element = document.getElementById(elementId);

  if (element) {
    // Render the receipt DOM element to a high-res canvas (scale 2 for sharpness)
    const canvas = await html2canvas(element, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdfWidthMm = 80; // Standard 80mm thermal paper width
    const pdfHeightMm = (canvas.height * pdfWidthMm) / canvas.width;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [pdfWidthMm, Math.max(100, pdfHeightMm)],
    });

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidthMm, pdfHeightMm, '', 'FAST');

    const blob = pdf.output('blob');
    const file = new File([blob], filename, { type: 'application/pdf' });

    return { pdf, blob, file, filename };
  } else {
    // Fallback: programmatic vector PDF generation if element is not in DOM
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, 200],
    });

    let y = 10;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text(settings.cafe_name || 'Pie Cafe', 40, y, { align: 'center' });
    y += 5;

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    if (settings.address) {
      pdf.text(settings.address, 40, y, { align: 'center', maxWidth: 70 });
      y += 8;
    }
    if (settings.gstin) {
      pdf.text(`GSTIN: ${settings.gstin}`, 40, y, { align: 'center' });
      y += 4;
    }

    pdf.line(5, y, 75, y);
    y += 4;

    pdf.setFontSize(8);
    pdf.text(`INVOICE: ${order.order_number}`, 5, y);
    pdf.text(order.order_type.toUpperCase(), 75, y, { align: 'right' });
    y += 4;
    pdf.text(`DATE: ${new Date(order.created_at).toLocaleString()}`, 5, y);
    y += 5;

    pdf.line(5, y, 75, y);
    y += 4;

    // Items Header
    pdf.setFont('helvetica', 'bold');
    pdf.text('ITEM', 5, y);
    pdf.text('QTY', 50, y, { align: 'center' });
    pdf.text('AMT', 75, y, { align: 'right' });
    y += 4;

    pdf.setFont('helvetica', 'normal');
    (order.items || []).forEach((item) => {
      pdf.text(item.item_name, 5, y, { maxWidth: 42 });
      pdf.text(String(item.quantity), 50, y, { align: 'center' });
      pdf.text(`INR ${Number(item.subtotal || 0).toFixed(2)}`, 75, y, { align: 'right' });
      y += 5;
    });

    pdf.line(5, y, 75, y);
    y += 4;

    pdf.text('Subtotal:', 5, y);
    pdf.text(`INR ${Number(order.subtotal || 0).toFixed(2)}`, 75, y, { align: 'right' });
    y += 4;

    if (Number(order.tax_amount || 0) > 0) {
      pdf.text(`GST (${(Number(settings.default_cgst_rate) || 2.5) + (Number(settings.default_sgst_rate) || 2.5)}%):`, 5, y);
      pdf.text(`INR ${Number(order.tax_amount || 0).toFixed(2)}`, 75, y, { align: 'right' });
      y += 4;
    }

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text('NET TOTAL:', 5, y);
    pdf.text(`INR ${Number(order.total_amount || 0).toFixed(2)}`, 75, y, { align: 'right' });
    y += 7;

    pdf.setFont('helvetica', 'italic');
    pdf.setFontSize(7);
    pdf.text(settings.invoice_footer_message || 'Thank you for your visit!', 40, y, { align: 'center' });

    const blob = pdf.output('blob');
    const file = new File([blob], filename, { type: 'application/pdf' });

    return { pdf, blob, file, filename };
  }
}

