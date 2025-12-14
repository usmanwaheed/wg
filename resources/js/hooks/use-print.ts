import { useCallback } from 'react';

interface PrintOptions {
    paperSize?: 'thermal' | 'a4';
    margins?: string;
    orientation?: 'portrait' | 'landscape';
}

export const usePrint = () => {
    const printElement = useCallback((element: HTMLElement, options: PrintOptions = {}) => {
        const { paperSize = 'thermal', margins = '0', orientation = 'portrait' } = options;
        
        // Create a new window for printing
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        
        if (!printWindow) {
            throw new Error('Unable to open print window. Please check popup blocker settings.');
        }

        // Get the element's HTML content
        const content = element.outerHTML;
        
        // Create print styles based on paper size
        const printStyles = paperSize === 'thermal' ? `
            <style>
                @media print {
                    @page {
                        size: 80mm auto;
                        margin: ${margins};
                    }
                    body {
                        margin: 0;
                        padding: 0;
                        font-family: 'Courier New', monospace;
                        font-size: 12px;
                        line-height: 1.2;
                        -webkit-print-color-adjust: exact;
                        color-adjust: exact;
                    }
                    .thermal-receipt {
                        width: 80mm !important;
                        max-width: none !important;
                        margin: 0 !important;
                        padding: 8px !important;
                    }
                    * {
                        -webkit-print-color-adjust: exact !important;
                        color-adjust: exact !important;
                    }
                }
                body {
                    font-family: 'Courier New', monospace;
                    margin: 0;
                    padding: 20px;
                    background: white;
                }
            </style>
        ` : `
            <style>
                @media print {
                    @page {
                        size: A4 ${orientation};
                        margin: ${margins};
                    }
                    body {
                        margin: 0;
                        padding: 20px;
                        font-family: Arial, sans-serif;
                        font-size: 14px;
                        line-height: 1.4;
                        -webkit-print-color-adjust: exact;
                        color-adjust: exact;
                    }
                    * {
                        -webkit-print-color-adjust: exact !important;
                        color-adjust: exact !important;
                    }
                }
                body {
                    font-family: Arial, sans-serif;
                    margin: 0;
                    padding: 20px;
                    background: white;
                }
            </style>
        `;

        // Write the HTML content to the print window
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Print Receipt</title>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                ${printStyles}
            </head>
            <body>
                ${content}
            </body>
            </html>
        `);

        printWindow.document.close();

        // Wait for content to load, then print
        printWindow.onload = () => {
            setTimeout(() => {
                printWindow.print();
                printWindow.close();
            }, 250);
        };
    }, []);

    const printThermalReceipt = useCallback((element: HTMLElement) => {
        printElement(element, { 
            paperSize: 'thermal',
            margins: '0'
        });
    }, [printElement]);

    const printA4Receipt = useCallback((element: HTMLElement) => {
        printElement(element, { 
            paperSize: 'a4',
            margins: '20mm',
            orientation: 'portrait'
        });
    }, [printElement]);

    return {
        printElement,
        printThermalReceipt,
        printA4Receipt
    };
};