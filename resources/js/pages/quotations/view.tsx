import { usePage, router } from '@inertiajs/react';
import { PageTemplate } from '@/components/page-template';
import { ArrowLeft, Edit, Printer, Download, Mail, CheckCircle, XCircle, Send, ShoppingCart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { hasPermission } from '@/utils/authorization';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/custom-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Copy } from 'lucide-react';
import { useState } from 'react';
import '../../../css/print.css';

export default function ViewQuotation() {
  const { t } = useTranslation();
  const { quotation, auth } = usePage().props as any;
  const permissions = auth?.permissions || [];
  const currency = auth?.user?.currency_symbol || '$';
  const [shareUrl, setShareUrl] = useState('');
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  
  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Quotations'), href: route('quotations.index') },
    { title: t('View Quotation') }
  ];

  const pageActions = [
    {
      label: t('Back'),
      icon: <ArrowLeft className="h-4 w-4 mr-2" />,
      variant: 'outline',
      onClick: () => router.visit(route('quotations.index'))
    }
  ];

  if (hasPermission(permissions, 'edit-quotations') && quotation.status !== 'converted') {
    pageActions.push({
      label: t('Edit'),
      icon: <Edit className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => router.visit(`/quotations/${quotation.id}/edit`)
    });
  }

  pageActions.push(
    {
      label: t('Print'),
      icon: <Printer className="h-4 w-4 mr-2" />,
      variant: 'outline',
      onClick: () => window.print()
    },
    {
      label: t('Share'),
      icon: <Mail className="h-4 w-4 mr-2" />,
      variant: 'outline',
      onClick: (e) => {
        e.preventDefault();
        handleShare();
      }
    }
  );

  if (hasPermission(permissions, 'send-quotations') && quotation.status === 'draft') {
    pageActions.push({
      label: t('Send'),
      icon: <Send className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleSend()
    });
  }

  if (hasPermission(permissions, 'approve-quotations') && quotation.status === 'sent') {
    pageActions.push({
      label: t('Approve'),
      icon: <CheckCircle className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleApprove()
    });
  }

  if (hasPermission(permissions, 'reject-quotations') && ['sent', 'approved'].includes(quotation.status)) {
    pageActions.push({
      label: t('Reject'),
      icon: <XCircle className="h-4 w-4 mr-2" />,
      variant: 'destructive',
      onClick: () => handleReject()
    });
  }

  if (hasPermission(permissions, 'convert-quotations') && quotation.status === 'approved') {
    pageActions.push({
      label: t('Convert to Sale'),
      icon: <ShoppingCart className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleConvertToSale()
    });
  };

  const calculateItemTotal = (item: any) => {
    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const taxRate = parseFloat(item.tax_rate) || 0;
    const lineSubtotal = quantity * unitPrice;
    const lineTax = (lineSubtotal * taxRate) / 100;
    return lineSubtotal + lineTax;
  };

  const calculateSubtotal = () => {
    return quotation.items?.reduce((sum: number, item: any) => {
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      return sum + (quantity * unitPrice);
    }, 0) || 0;
  };

  const calculateTotalTax = () => {
    return quotation.items?.reduce((sum: number, item: any) => {
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      const taxRate = parseFloat(item.tax_rate) || 0;
      const lineSubtotal = quantity * unitPrice;
      return sum + ((lineSubtotal * taxRate) / 100);
    }, 0) || 0;
  };

  const calculateAfterDiscount = () => {
    return calculateSubtotal() - (parseFloat(quotation.discount_amount) || 0);
  };

  const calculateGrandTotal = () => {
    return calculateAfterDiscount() + calculateTotalTax();
  };

  const handleShare = async () => {
    if (shareUrl) {
      setShowShareDialog(true);
      return;
    }

    try {
      const response = await fetch(route('quotations.share', quotation.id), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      });
      
      const data = await response.json();
      
      if (response.ok && data.share_url) {
        setShareUrl(data.share_url);
        setShowShareDialog(true);
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(t('Network error occurred'));
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareUrl);
    toast.success(t('Link copied to clipboard'));
  };

  const handleSend = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const response = await fetch(route('quotations.send', quotation.id), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      });
      
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message);
        router.reload();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(t('Network error occurred'));
    }
    setProcessing(false);
  };

  const handleApprove = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const response = await fetch(route('quotations.approve', quotation.id), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      });
      
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message);
        router.reload();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(t('Network error occurred'));
    }
    setProcessing(false);
  };

  const handleReject = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const response = await fetch(route('quotations.reject', quotation.id), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      });
      
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message);
        router.reload();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(t('Network error occurred'));
    }
    setProcessing(false);
  };

  const handleConvertToSale = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const response = await fetch(route('quotations.convert-to-sale', quotation.id), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      });
      
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message);
        if (data.sale_id) {
          router.visit(route('sales.show', data.sale_id));
        } else {
          router.reload();
        }
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(t('Network error occurred'));
    }
    setProcessing(false);
  };

  return (
      <PageTemplate title={quotation.quotation_number} actions={pageActions} breadcrumbs={breadcrumbs}>
      <div className="max-w-4xl mx-auto print:max-w-full print:mx-0">
        <Card className="print:shadow-none print:border-0 print:m-0">
          <CardContent className="p-8 print:p-4">
            {/* Header */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-3">{t('QUOTATION')}</h1>
                <div className="text-sm space-y-1">
                  <p><strong>{t('Quotation #')}:</strong> {quotation.quotation_number}</p>
                  <p><strong>{t('Date')}:</strong> {new Date(quotation.quotation_date).toLocaleDateString()}</p>
                  <p><strong>{t('Valid Until')}:</strong> {new Date(quotation.valid_until).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="no-print">
                <span className={`px-3 py-1 text-sm font-medium rounded ${
                  quotation.status === 'approved' ? 'bg-green-100 text-green-800' :
                  quotation.status === 'rejected' ? 'bg-red-100 text-red-800' :
                  quotation.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                  quotation.status === 'converted' ? 'bg-purple-100 text-purple-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {t(quotation.status?.toUpperCase())}
                </span>
              </div>
            </div>

            {/* Company & Customer Info */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">{t('From')}:</h3>
                <div className="text-sm space-y-1">
                  <p className="font-medium">{quotation.branch?.name}</p>
                  {quotation.branch?.address && <p>{quotation.branch.address}</p>}
                  {quotation.branch?.phone && <p>{t('Phone')}: {quotation.branch.phone}</p>}
                  {quotation.branch?.email && <p>{t('Email')}: {quotation.branch.email}</p>}
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">{t('To')}:</h3>
                <div className="text-sm space-y-1">
                  <p className="font-medium">{quotation.customer?.name}</p>
                  {quotation.customer?.address && <p>{quotation.customer.address}</p>}
                  {quotation.customer?.phone && <p>{t('Phone')}: {quotation.customer.phone}</p>}
                  {quotation.customer?.email && <p>{t('Email')}: {quotation.customer.email}</p>}
                </div>
              </div>
            </div>

            <Separator className="my-6" />

            {/* Items Table */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-3">{t('Items')}</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="border border-gray-300 px-3 py-2 text-left text-sm font-medium">#</th>
                      <th className="border border-gray-300 px-3 py-2 text-left text-sm font-medium">{t('Description')}</th>
                      <th className="border border-gray-300 px-3 py-2 text-center text-sm font-medium">{t('Qty')}</th>
                      <th className="border border-gray-300 px-3 py-2 text-right text-sm font-medium">{t('Unit Price')}</th>
                      <th className="border border-gray-300 px-3 py-2 text-right text-sm font-medium">{t('Tax %')}</th>
                      <th className="border border-gray-300 px-3 py-2 text-right text-sm font-medium">{t('Amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotation.items?.map((item: any, index: number) => (
                      <tr key={index}>
                        <td className="border border-gray-300 px-3 py-2 text-sm">{index + 1}</td>
                        <td className="border border-gray-300 px-3 py-2 text-sm">
                          {item.product?.name || item.product_name || '-'}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm text-center">
                          {item.quantity}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm text-right">
                          {currency}{(parseFloat(item.unit_price) || 0).toFixed(2)}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm text-right">
                          {(parseFloat(item.tax_rate) || 0).toFixed(1)}%
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm text-right font-medium">
                          {currency}{calculateItemTotal(item).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals */}
            <div className="flex justify-end mb-6">
              <div className="w-80">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>{t('Subtotal')}:</span>
                    <span>{currency}{calculateSubtotal().toFixed(2)}</span>
                  </div>
                  {parseFloat(quotation.discount_amount) > 0 && (
                    <div className="flex justify-between">
                      <span>{t('Discount')}:</span>
                      <span className="text-red-600">-{currency}{(parseFloat(quotation.discount_amount) || 0).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>{t('After Discount')}:</span>
                    <span>{currency}{calculateAfterDiscount().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('Total Tax')}:</span>
                    <span>{currency}{calculateTotalTax().toFixed(2)}</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between text-lg font-bold">
                      <span>{t('Grand Total')}:</span>
                      <span>{currency}{calculateGrandTotal().toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes & Terms */}
            {(quotation.notes || quotation.terms_conditions) && (
              <div className="border-t pt-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {quotation.notes && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">{t('Notes')}</h4>
                      <div className="text-sm text-gray-600">
                        {quotation.notes}
                      </div>
                    </div>
                  )}
                  {quotation.terms_conditions && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">{t('Terms & Conditions')}</h4>
                      <div className="text-sm text-gray-600">
                        {quotation.terms_conditions}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="mt-8 pt-4 border-t text-center text-sm text-gray-500">
              <p>{t('Thank you for your business!')}</p>
              <p className="mt-1">{t('Generated on')} {new Date().toLocaleDateString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Dialog open={showShareDialog} onOpenChange={setShowShareDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Share Quotation')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Input value={shareUrl} readOnly className="flex-1" />
              <Button onClick={copyToClipboard} size="sm">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-gray-600">{t('Share this link with your customer to view the quotation')}</p>
          </div>
        </DialogContent>
      </Dialog>
    </PageTemplate>
  );
}