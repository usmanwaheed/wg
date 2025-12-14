interface SaleData {
    id: number;
    sale_number: string;
    customer: {
        id: number;
        name: string;
        email?: string;
        phone?: string;
    };
    items: Array<{
        id: number;
        name: string;
        product_name?: string;
        quantity: number;
        unit_price: number;
        tax_rate?: string;
        line_total: number;
    }>;
    subtotal: number;
    tax_amount: number;
    discount_amount?: number;
    total_amount: number;
    paid_amount: number;
    payment_method: string;
    notes?: string;
    sale_date: string;
    cash_register?: {
        name: string;
        branch?: {
            name: string;
            address?: string;
            phone?: string;
        };
    };
}

interface CompanyInfo {
    name: string;
    address?: string;
    phone?: string;
    email?: string;
}

export const generateReceiptPDF = async (sale: SaleData, companyInfo: CompanyInfo): Promise<void> => {
    const changeAmount = Math.max(0, Number(sale.paid_amount || 0) - Number(sale.total_amount || 0));

    // Create HTML content for PDF
    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Receipt ${sale.sale_number}</title>
            <style>
                body {
                    font-family: 'Courier New', monospace;
                    font-size: 12px;
                    line-height: 1.3;
                    margin: 0;
                    padding: 20px;
                    max-width: 300px;
                    margin: 0 auto;
                }
                .header {
                    text-align: center;
                    margin-bottom: 15px;
                }
                .company-name {
                    font-weight: bold;
                    font-size: 14px;
                    margin-bottom: 5px;
                }
                .separator {
                    border-top: 1px dashed #000;
                    margin: 10px 0;
                }
                .row {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 2px;
                }
                .item {
                    margin-bottom: 8px;
                }
                .item-details {
                    font-size: 10px;
                    color: #666;
                    margin-left: 10px;
                }
                .total-row {
                    border-top: 1px solid #000;
                    padding-top: 5px;
                    font-weight: bold;
                }
                .footer {
                    text-align: center;
                    margin-top: 15px;
                    font-size: 10px;
                }
                .notes {
                    margin: 10px 0;
                    font-size: 10px;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="company-name">${companyInfo.name}</div>
                ${companyInfo.address ? `<div style="font-size: 10px; margin-bottom: 3px;">${companyInfo.address}</div>` : ''}
                ${companyInfo.phone ? `<div style="font-size: 10px; margin-bottom: 3px;">${companyInfo.phone}</div>` : ''}
            </div>

            <div class="separator"></div>

            <div class="row">
                <span>Receipt #:</span>
                <span>${sale.sale_number}</span>
            </div>
            <div class="row">
                <span>Date:</span>
                <span>${new Date(sale.sale_date).toLocaleString()}</span>
            </div>
            ${sale.cash_register ? `
            <div class="row">
                <span>Register:</span>
                <span>${sale.cash_register.name}</span>
            </div>
            ` : ''}
            ${sale.cash_register?.branch ? `
            <div class="row">
                <span>Branch:</span>
                <span>${sale.cash_register.branch.name}</span>
            </div>
            ` : ''}

            <div class="separator"></div>

            <div class="row">
                <span>Customer:</span>
                <span>${sale.customer?.name || 'Walk-in'}</span>
            </div>
            ${sale.customer?.phone ? `
            <div class="row">
                <span>Phone:</span>
                <span>${sale.customer.phone}</span>
            </div>
            ` : ''}
            ${sale.customer?.email ? `
            <div class="row">
                <span>E-mail:</span>
                <span>${sale.customer.email}</span>
            </div>
            ` : ''}

            <div class="separator"></div>

            <div class="row">
                <span>Product Name:</span>
                <span>${sale.items?.map(item => item.product_name || item.name || item.product?.name).join(', ')}</span>
            </div>
            <div class="row">
                <span>Price:</span>
                <span>$${Number(sale.items?.reduce((sum, item) => sum + (Number(item.unit_price || 0) * item.quantity), 0) || 0).toFixed(2)}</span>
            </div>
            <div class="row">
                <span>Qty:</span>
                <span>${sale.items?.reduce((sum, item) => sum + item.quantity, 0) || 0}</span>
            </div>
            <div class="row">
                <span>SubTotal:</span>
                <span>$${Number(sale.subtotal || 0).toFixed(2)}</span>
            </div>
            <div class="row">
                <span>Tax(%):</span>
                <span>${sale.items?.map(item => `${item.tax_rate}%`).join(', ') || '0%'}</span>
            </div>
            <div class="row">
                <span>Tax Amount:</span>
                <span>$${Number(sale.tax_amount || 0).toFixed(2)}</span>
            </div>
            ${sale.discount_amount && Number(sale.discount_amount) > 0 ? `
            <div class="row">
                <span>Discount:</span>
                <span>-$${Number(sale.discount_amount).toFixed(2)}</span>
            </div>
            ` : ''}
            <div class="row total-row">
                <span>Total:</span>
                <span>$${Number(sale.total_amount || 0).toFixed(2)}</span>
            </div>

            <div class="separator"></div>

            <div class="row">
                <span>Payment:</span>
                <span style="text-transform: capitalize;">${sale.payment_method.replace('_', ' ')}</span>
            </div>
            <div class="row">
                <span>Paid:</span>
                <span>$${Number(sale.paid_amount || 0).toFixed(2)}</span>
            </div>
            ${changeAmount > 0 ? `
            <div class="row" style="font-weight: bold;">
                <span>Change:</span>
                <span>$${changeAmount.toFixed(2)}</span>
            </div>
            ` : ''}

            ${sale.notes ? `
            <div class="separator"></div>
            <div class="notes">
                Notes: ${sale.notes}
            </div>
            ` : ''}

            <div class="separator"></div>

            <div class="footer">
                <div>Thank you for your business!</div>
                <div style="margin-top: 10px;">* * * * * * * * * * * * * *</div>
            </div>
        </body>
        </html>
    `;

    // Create a blob with the HTML content
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    // Create a temporary link and trigger download
    const link = document.createElement('a');
    link.href = url;
    link.download = `receipt-${sale.sale_number}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up the URL
    URL.revokeObjectURL(url);
};

// Generate PDF using window.print
export const generateReceiptPDFViaPrint = (sale: SaleData, companyInfo: CompanyInfo): void => {
    const changeAmount = Math.max(0, Number(sale.paid_amount || 0) - Number(sale.total_amount || 0));

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    
    if (!printWindow) {
        throw new Error('Unable to open print window. Please check popup blocker settings.');
    }

    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Receipt ${sale.sale_number}</title>
            <style>
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 20mm;
                    }
                    body {
                        -webkit-print-color-adjust: exact;
                        color-adjust: exact;
                    }
                }
                body {
                    font-family: Arial, sans-serif;
                    font-size: 14px;
                    line-height: 1.4;
                    margin: 0;
                    padding: 20px;
                    max-width: 400px;
                    margin: 0 auto;
                }
                .header {
                    text-align: center;
                    margin-bottom: 20px;
                    border-bottom: 2px solid #000;
                    padding-bottom: 15px;
                }
                .company-name {
                    font-weight: bold;
                    font-size: 18px;
                    margin-bottom: 8px;
                }
                .separator {
                    border-top: 1px dashed #000;
                    margin: 15px 0;
                }
                .row {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 5px;
                }
                .item {
                    margin-bottom: 10px;
                    padding: 5px 0;
                }
                .item-details {
                    font-size: 12px;
                    color: #666;
                    margin-left: 15px;
                }
                .total-section {
                    border-top: 2px solid #000;
                    padding-top: 10px;
                    margin-top: 15px;
                }
                .total-row {
                    font-weight: bold;
                    font-size: 16px;
                }
                .footer {
                    text-align: center;
                    margin-top: 30px;
                    padding-top: 15px;
                    border-top: 1px solid #000;
                }
                .notes {
                    margin: 15px 0;
                    padding: 10px;
                    background-color: #f5f5f5;
                    border-left: 3px solid #007bff;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="company-name">${companyInfo.name}</div>
                ${companyInfo.address ? `<div style="font-size: 12px; margin-bottom: 5px; color: #666;">${companyInfo.address}</div>` : ''}
                ${companyInfo.phone ? `<div style="font-size: 12px; margin-bottom: 5px; color: #666;">${companyInfo.phone}</div>` : ''}
            </div>

            <div class="row">
                <span><strong>Receipt #:</strong></span>
                <span>${sale.sale_number}</span>
            </div>
            <div class="row">
                <span><strong>Date:</strong></span>
                <span>${new Date(sale.sale_date).toLocaleString()}</span>
            </div>
            ${sale.cash_register ? `
            <div class="row">
                <span><strong>Register:</strong></span>
                <span>${sale.cash_register.name}</span>
            </div>
            ` : ''}
            ${sale.cash_register?.branch ? `
            <div class="row">
                <span><strong>Branch:</strong></span>
                <span>${sale.cash_register.branch.name}</span>
            </div>
            ` : ''}

            <div class="separator"></div>

            <div class="row">
                <span><strong>Customer:</strong></span>
                <span>${sale.customer?.name || 'Walk-in'}</span>
            </div>
            ${sale.customer?.phone ? `
            <div class="row">
                <span><strong>Phone:</strong></span>
                <span>${sale.customer.phone}</span>
            </div>
            ` : ''}
            ${sale.customer?.email ? `
            <div class="row">
                <span><strong>E-mail:</strong></span>
                <span>${sale.customer.email}</span>
            </div>
            ` : ''}

            <div class="separator"></div>

            <div class="total-section">
                <div class="row">
                    <span>Product Name:</span>
                    <span>${sale.items?.map(item => item.product_name || item.name || item.product?.name).join(', ')}</span>
                </div>
                <div class="row">
                    <span>Price:</span>
                    <span>$${Number(sale.items?.reduce((sum, item) => sum + (Number(item.unit_price || 0) * item.quantity), 0) || 0).toFixed(2)}</span>
                </div>
                <div class="row">
                    <span>Qty:</span>
                    <span>${sale.items?.reduce((sum, item) => sum + item.quantity, 0) || 0}</span>
                </div>
                <div class="row">
                    <span>SubTotal:</span>
                    <span>$${Number(sale.subtotal || 0).toFixed(2)}</span>
                </div>
                <div class="row">
                    <span>Tax(%):</span>
                    <span>${sale.items?.map(item => `${item.tax_rate}%`).join(', ') || '0%'}</span>
                </div>
                <div class="row">
                    <span>Tax Amount:</span>
                    <span>$${Number(sale.tax_amount || 0).toFixed(2)}</span>
                </div>
                ${sale.discount_amount && Number(sale.discount_amount) > 0 ? `
                <div class="row">
                    <span>Discount:</span>
                    <span>-$${Number(sale.discount_amount).toFixed(2)}</span>
                </div>
                ` : ''}
                <div class="row total-row">
                    <span>Total:</span>
                    <span>$${Number(sale.total_amount || 0).toFixed(2)}</span>
                </div>
            </div>

            <div class="separator"></div>

            <div class="row">
                <span><strong>Payment Method:</strong></span>
                <span style="text-transform: capitalize;">${sale.payment_method.replace('_', ' ')}</span>
            </div>
            <div class="row">
                <span><strong>Amount Paid:</strong></span>
                <span>$${Number(sale.paid_amount || 0).toFixed(2)}</span>
            </div>
            ${changeAmount > 0 ? `
            <div class="row">
                <span><strong>Change Given:</strong></span>
                <span>$${changeAmount.toFixed(2)}</span>
            </div>
            ` : ''}

            ${sale.notes ? `
            <div class="notes">
                <strong>Notes:</strong> ${sale.notes}
            </div>
            ` : ''}

            <div class="footer">
                <h3>Thank you for your business!</h3>
            </div>
        </body>
        </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    printWindow.onload = () => {
        setTimeout(() => {
            printWindow.print();
        }, 500);
    };
};