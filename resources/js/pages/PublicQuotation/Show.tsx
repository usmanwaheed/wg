import { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { CheckCircle, XCircle, FileText } from 'lucide-react';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PublicQuotationShow() {
  const { t } = useTranslation();
  const { quotation } = usePage().props as any;
  const [processing, setProcessing] = useState(false);

  const handleApprove = async () => {
    setProcessing(true);
    try {
      const response = await fetch(`/quotations/public/${quotation.id}/approve${window.location.search}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      });
      
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message);
        window.location.reload();
      } else {
        console.error('Approve error:', data);
        toast.error(data.message);
      }
    } catch (error) {
      console.error('Approve catch error:', error);
      toast.error(t('Network error occurred'));
    }
    setProcessing(false);
  };

  const handleReject = async () => {
    setProcessing(true);
    try {
      const response = await fetch(`/quotations/public/${quotation.id}/reject${window.location.search}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      });
      
      const data = await response.json();
      if (response.ok) {
        toast.success(data.message);
        window.location.reload();
      } else {
        console.error('Reject error:', data);
        toast.error(data.message);
      }
    } catch (error) {
      console.error('Reject catch error:', error);
      toast.error(t('Network error occurred'));
    }
    setProcessing(false);
  };

  const calculateGrandTotal = () => {
    const subtotal = quotation.items?.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item.quantity) * parseFloat(item.unit_price));
    }, 0) || 0;
    
    const discount = parseFloat(quotation.discount_amount) || 0;
    const tax = quotation.items?.reduce((sum: number, item: any) => {
      const lineSubtotal = parseFloat(item.quantity) * parseFloat(item.unit_price);
      return sum + ((lineSubtotal * parseFloat(item.tax_rate)) / 100);
    }, 0) || 0;
    
    return subtotal - discount + tax;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold flex items-center justify-center gap-2">
              <FileText className="h-6 w-6" />
              {t('Quotation Review')}
            </CardTitle>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="text-center">
              <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                quotation.status === 'approved' ? 'bg-green-100 text-green-800' :
                quotation.status === 'rejected' ? 'bg-red-100 text-red-800' :
                'bg-yellow-100 text-yellow-800'
              }`}>
                {quotation.status.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-2">{t('From')}:</h3>
                <p className="font-medium">{quotation.branch?.name}</p>
                {quotation.branch?.address && <p>{quotation.branch.address}</p>}
                {quotation.branch?.phone && <p>{t('Phone')}: {quotation.branch.phone}</p>}
                {quotation.branch?.email && <p>{t('Email')}: {quotation.branch.email}</p>}
              </div>
              <div>
                <h3 className="font-semibold mb-2">{t('To')}:</h3>
                <p className="font-medium">{quotation.customer?.name}</p>
                {quotation.customer?.address && <p>{quotation.customer.address}</p>}
                {quotation.customer?.phone && <p>{t('Phone')}: {quotation.customer.phone}</p>}
                {quotation.customer?.email && <p>{t('Email')}: {quotation.customer.email}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-2">{t('Quotation Details')}</h3>
                <p><strong>{t('Number')}:</strong> {quotation.quotation_number}</p>
                <p><strong>{t('Date')}:</strong> {new Date(quotation.quotation_date).toLocaleDateString()}</p>
                <p><strong>{t('Valid Until')}:</strong> {new Date(quotation.valid_until).toLocaleDateString()}</p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-3">{t('Items')}</h3>
              <table className="w-full border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 px-3 py-2 text-left">#</th>
                    <th className="border border-gray-300 px-3 py-2 text-left">{t('Description')}</th>
                    <th className="border border-gray-300 px-3 py-2 text-center">{t('Qty')}</th>
                    <th className="border border-gray-300 px-3 py-2 text-right">{t('Unit Price')}</th>
                    <th className="border border-gray-300 px-3 py-2 text-right">{t('Amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {quotation.items?.map((item: any, index: number) => (
                    <tr key={index}>
                      <td className="border border-gray-300 px-3 py-2">{index + 1}</td>
                      <td className="border border-gray-300 px-3 py-2">{item.product?.name || item.product_name}</td>
                      <td className="border border-gray-300 px-3 py-2 text-center">{item.quantity}</td>
                      <td className="border border-gray-300 px-3 py-2 text-right">${parseFloat(item.unit_price).toFixed(2)}</td>
                      <td className="border border-gray-300 px-3 py-2 text-right">${parseFloat(item.line_total).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <div className="w-80 space-y-2">
                <div className="flex justify-between">
                  <span>{t('Subtotal')}:</span>
                  <span>${parseFloat(quotation.subtotal).toFixed(2)}</span>
                </div>
                {parseFloat(quotation.discount_amount) > 0 && (
                  <div className="flex justify-between text-red-600">
                    <span>{t('Discount')}:</span>
                    <span>-${parseFloat(quotation.discount_amount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>{t('Tax')}:</span>
                  <span>${parseFloat(quotation.tax_amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>{t('Total')}:</span>
                  <span>${parseFloat(quotation.total_amount).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {quotation.status === 'sent' && (
              <div className="flex justify-center gap-4 pt-6">
                <Button
                  onClick={handleApprove}
                  disabled={processing}
                  className="bg-green-600 hover:bg-green-700 text-white px-8 py-3"
                >
                  <CheckCircle className="h-5 w-5 mr-2" />
                  {t('Approve Quotation')}
                </Button>
                <Button
                  onClick={handleReject}
                  disabled={processing}
                  variant="destructive"
                  className="px-8 py-3"
                >
                  <XCircle className="h-5 w-5 mr-2" />
                  {t('Reject Quotation')}
                </Button>
              </div>
            )}

            {quotation.status !== 'sent' && (
              <div className="text-center text-gray-600">
                {t('This quotation has already been')} {t(quotation.status)}.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}