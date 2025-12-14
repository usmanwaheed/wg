import { useState } from 'react';
import { PageTemplate } from '@/components/page-template';
import { usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Printer, Settings, QrCode, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/custom-toast';

export default function BarcodePrint() {
  const { t } = useTranslation();
  const { products } = usePage().props as any;
  
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [barcodeField, setBarcodeField] = useState('sku');
  const [productCopies, setProductCopies] = useState<{[key: number]: number}>({});
  const [searchTerm, setSearchTerm] = useState('');

  const handleProductSelect = (productId: number, checked: boolean) => {
    if (checked) {
      setSelectedProducts([...selectedProducts, productId]);
      setProductCopies({...productCopies, [productId]: 1});
    } else {
      setSelectedProducts(selectedProducts.filter(id => id !== productId));
      const newCopies = {...productCopies};
      delete newCopies[productId];
      setProductCopies(newCopies);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const productIds = products?.data?.map((p: any) => p.id) || [];
      setSelectedProducts(productIds);
      const newCopies: {[key: number]: number} = {};
      productIds.forEach(id => newCopies[id] = 1);
      setProductCopies(newCopies);
    } else {
      setSelectedProducts([]);
      setProductCopies({});
    }
  };

  const handlePrintBarcodes = () => {
    if (selectedProducts.length === 0) {
      toast.error(t('Please select at least one product'));
      return;
    }
    
    const invalidProducts = selectedProducts.filter(id => !productCopies[id] || productCopies[id] <= 0);
    if (invalidProducts.length > 0) {
      toast.error(t('Please enter valid copy quantities for all selected products'));
      return;
    }
    
    const selectedProductsData = products?.data?.filter((p: any) => 
      selectedProducts.includes(p.id)
    );
    
    generateBarcodeSheet(selectedProductsData, barcodeField, productCopies);
    setSelectedProducts([]);
    setProductCopies({});
  };

  const generateBarcodeSheet = (products: any[], field: string, copiesMap: {[key: number]: number}) => {
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    
    if (!printWindow) {
      toast.error(t('Unable to open print window'));
      return;
    }

    const barcodes = products.flatMap(product => 
      Array(copiesMap[product.id] || 1).fill(null).map(() => {
        let barcodeValue = product[field] || product.sku;
        
        // Clean and format the value for proper barcode generation
        if (field === 'name') {
          // Keep original name with spaces, just remove special characters
          barcodeValue = barcodeValue.replace(/[^A-Za-z0-9\s]/g, '').substring(0, 25);
          // Ensure minimum length for CODE128
          if (barcodeValue.trim().length < 3) {
            barcodeValue = `PRD${product.id}`;
          }
        } else if (field === 'id') {
          // Pad ID with zeros to ensure consistent length
          barcodeValue = `PRD${String(product.id).padStart(6, '0')}`;
        }
        
        return {
          value: barcodeValue,
          name: product.name,
          price: product.selling_price
        };
      })
    );

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Product Barcodes</title>
        <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .barcode-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
          .barcode-item { 
            border: 1px solid #ccc; 
            padding: 10px; 
            text-align: center; 
            page-break-inside: avoid;
          }
          .barcode-item svg { margin: 5px 0; }
          .product-name { font-size: 12px; font-weight: bold; margin-bottom: 5px; }
          .product-price { font-size: 11px; color: #666; }
          .barcode-value { font-size: 10px; margin-top: 5px; }
          @media print {
            body { margin: 0; }
            .barcode-grid { gap: 5px; }
          }
        </style>
      </head>
      <body>
        <div class="barcode-grid">
          ${barcodes.map((barcode, index) => `
            <div class="barcode-item">
              <div class="product-name">${barcode.name}</div>
              <svg id="barcode-${index}"></svg>
              <div class="product-price">${Number(barcode.price || 0).toFixed(2)}</div>
              <div class="barcode-value">${barcode.value}</div>
            </div>
          `).join('')}
        </div>
        <script>
          window.onload = function() {
            ${barcodes.map((barcode, index) => `
              try {
                if ("${barcode.value}".trim()) {
                  JsBarcode("#barcode-${index}", "${barcode.value}", {
                    format: "CODE128",
                    width: 2,
                    height: 50,
                    displayValue: false
                  });
                }
              } catch(e) {
                console.error('Barcode generation failed for ${barcode.value}:', e);
                document.getElementById('barcode-${index}').innerHTML = '<div style="text-align:center;padding:10px;">Invalid barcode data</div>';
              }
            `).join('')}
            
            setTimeout(() => {
              window.print();
            }, 1500);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    toast.success(t('Barcode sheet generated'));
  };

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Barcode Print') }
  ];

  return (
    <PageTemplate title={t("Barcode Print")} url="/barcode-print" breadcrumbs={breadcrumbs}>
      <div className="space-y-6">
        {/* Settings Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Settings className="h-5 w-5 mr-2" />
              {t('Barcode Settings')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="barcode-field">{t('Barcode Field')}</Label>
                <Select value={barcodeField} onValueChange={setBarcodeField}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sku">{t('SKU')}</SelectItem>
                    <SelectItem value="name">{t('Product Name')}</SelectItem>
                    <SelectItem value="id">{t('Product ID')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button onClick={handlePrintBarcodes} disabled={selectedProducts.length === 0}>
                  <Printer className="h-4 w-4 mr-2" />
                  {t('Print Barcodes')} ({Object.values(productCopies).reduce((sum, copies) => sum + (copies || 0), 0)})
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Products Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <QrCode className="h-5 w-5 mr-2" />
                  {t('Select Products')}
                </div>
                <Input
                  placeholder={t('Search products...')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-64"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="select-all"
                  checked={selectedProducts.length === products?.data?.length}
                  onCheckedChange={handleSelectAll}
                />
                <Label htmlFor="select-all">{t('Select All')}</Label>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
              {products?.data?.filter((product: any) => 
                product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                product.selling_price.toString().includes(searchTerm)
              ).map((product: any) => (
                <div key={product.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                  <Checkbox
                    id={`product-${product.id}`}
                    checked={selectedProducts.includes(product.id)}
                    onCheckedChange={(checked) => handleProductSelect(product.id, checked)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor={`product-${product.id}`} className="font-medium cursor-pointer">
                          {product.name} <span className="text-sm text-gray-500 font-normal">(SKU: {product.sku})</span>
                        </Label>
                        <div className="text-sm text-green-600 font-medium">
                          {t('Price')}: {window.appSettings.formatCurrency(product.selling_price || 0)}
                        </div>
                      </div>
                      {selectedProducts.includes(product.id) && (
                        <div className="flex items-center space-x-2">
                          <Label className="text-xs text-gray-600">{t('Copies:')}:</Label>
                          <Input
                            type="number"
                            min="1"
                            max="50"
                            value={productCopies[product.id] || ''}
                            onChange={(e) => setProductCopies({...productCopies, [product.id]: Number(e.target.value) || 0})}
                            className="w-16 h-7 text-sm"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageTemplate>
  );
}