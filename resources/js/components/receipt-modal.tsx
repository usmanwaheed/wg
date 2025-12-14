import React, { useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, Download, FileText, Receipt } from 'lucide-react';
import { ThermalReceipt } from './thermal-receipt';
import { usePrint } from '@/hooks/use-print';
import { generateReceiptPDF, generateReceiptPDFViaPrint } from '@/utils/pdf-generator';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';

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
        quantity: number;
        unit_price: number;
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

interface ReceiptModalProps {
    isOpen: boolean;
    onClose: () => void;
    sale: SaleData;
    companyInfo?: CompanyInfo;
}

export default function ReceiptModal({
    isOpen,
    onClose,
    sale,
    companyInfo = {
        name: 'Your Company',
        address: '',
        phone: '',
        email: ''
    }
}: ReceiptModalProps) {
    const { t } = useTranslation();
    const receiptRef = useRef<HTMLDivElement>(null);
    const { printThermalReceipt, printA4Receipt } = usePrint();

    const handleThermalPrint = () => {
        if (!receiptRef.current) {
            toast.error(t('Receipt not ready for printing'));
            return;
        }

        try {
            printThermalReceipt(receiptRef.current);
            toast.success(t('Thermal receipt sent to printer'));
        } catch (error) {
            console.error('Print error:', error);
            toast.error(t('Failed to print thermal receipt'));
        }
    };

    const handleA4Print = () => {
        if (!receiptRef.current) {
            toast.error(t('Receipt not ready for printing'));
            return;
        }

        try {
            printA4Receipt(receiptRef.current);
            toast.success(t('A4 receipt sent to printer'));
        } catch (error) {
            console.error('Print error:', error);
            toast.error(t('Failed to print A4 receipt'));
        }
    };

    const handleDownloadHTML = async () => {
        try {
            await generateReceiptPDF(sale, companyInfo);
            toast.success(t('Receipt HTML downloaded successfully'));
        } catch (error) {
            console.error('Download error:', error);
            toast.error(t('Failed to download receipt'));
        }
    };

    const handleGeneratePDF = () => {
        try {
            generateReceiptPDFViaPrint(sale, companyInfo);
            toast.success(t('PDF receipt opened in new window'));
        } catch (error) {
            console.error('PDF generation error:', error);
            toast.error(t('Failed to generate PDF receipt'));
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent 
                className="max-w-md max-h-[90vh] overflow-y-auto"
                onPointerDownOutside={() => onClose()}
                onInteractOutside={() => onClose()}
            >
                <DialogHeader>
                    <DialogTitle className="flex items-center">
                        <Receipt className="h-5 w-5 mr-2" />
                        {t('Receipt Preview')} - {sale.sale_number}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Receipt Preview */}
                    <div className="border rounded-lg p-4 bg-gray-50 max-h-96 overflow-y-auto">
                        <ThermalReceipt
                            ref={receiptRef}
                            sale={sale}
                            companyInfo={companyInfo}
                        />
                    </div>

                    {/* Print Actions */}
                    <div className="space-y-3">
                        <div className="text-sm font-medium text-gray-700">{t('Print Options')}</div>
                        <div className="grid grid-cols-2 gap-3">
                            <Button
                                onClick={handleThermalPrint}
                                className="flex items-center justify-center"
                                variant="default"
                            >
                                <Printer className="h-4 w-4 mr-2" />
                                {t('Thermal Print')}
                            </Button>

                            <Button
                                onClick={handleA4Print}
                                className="flex items-center justify-center"
                                variant="outline"
                            >
                                <FileText className="h-4 w-4 mr-2" />
                                {t('A4 Print')}
                            </Button>
                        </div>
                    </div>

                    {/* PDF Download Actions */}
                    <div className="space-y-3">
                        <div className="text-sm font-medium text-gray-700">{t('Download Options')}</div>
                        <div className="grid grid-cols-2 gap-3">
                            <Button
                                onClick={handleDownloadHTML}
                                className="flex items-center justify-center"
                                variant="outline"
                            >
                                <Download className="h-4 w-4 mr-2" />
                                {t('HTML File')}
                            </Button>

                            <Button
                                onClick={handleGeneratePDF}
                                className="flex items-center justify-center"
                                variant="outline"
                            >
                                <FileText className="h-4 w-4 mr-2" />
                                {t('Generate PDF')}
                            </Button>
                        </div>
                    </div>

                    {/* Print Tips */}
                    <div className="text-xs text-gray-600 bg-blue-50 p-3 rounded-lg">
                        <div className="font-medium mb-1">{t('Options Guide:')}</div>
                        <ul className="space-y-1">
                            <li>• <strong>{t('Thermal Print:')}</strong> {t('80mm format for thermal printers')}</li>
                            <li>• <strong>{t('A4 Print:')}</strong> {t('Standard paper with detailed layout')}</li>
                            <li>• <strong>{t('HTML File:')}</strong> {t('Save as HTML for custom formatting')}</li>
                            <li>• <strong>{t('Generate PDF:')}</strong> {t('Create PDF using browser\'s print function')}</li>
                        </ul>
                    </div>

                    {/* Close Button */}
                    <div className="flex justify-end">
                        <Button variant="outline" onClick={onClose}>
                            {t('Close')}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}