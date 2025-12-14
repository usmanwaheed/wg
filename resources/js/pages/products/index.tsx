import { useState, useEffect } from 'react';
import { PageTemplate } from '@/components/page-template';
import { usePage, router } from '@inertiajs/react';
import { Plus, Eye, Edit, Trash2, MoreHorizontal, Lock, Unlock, QrCode } from 'lucide-react';
import { hasPermission } from '@/utils/authorization';
import { CrudTable } from '@/components/CrudTable';
import { CrudFormModal } from '@/components/CrudFormModal';
import { CrudDeleteModal } from '@/components/CrudDeleteModal';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';

// Declare JsBarcode for TypeScript
declare global {
  interface Window {
    JsBarcode: any;
  }
}
import { Pagination } from '@/components/ui/pagination';
import { SearchAndFilterBar } from '@/components/ui/search-and-filter-bar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export default function Products() {
  const { t } = useTranslation();
  const { auth, products, categories, brands, units, taxes, filters: pageFilters = {} } = usePage().props as any;
  const permissions = auth?.permissions || [];

  const [activeView, setActiveView] = useState('list');
  const [searchTerm, setSearchTerm] = useState(pageFilters.search || '');
  const [showFilters, setShowFilters] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'view'>('create');
  const [barcodeField, setBarcodeField] = useState('sku');

  const hasActiveFilters = () => searchTerm !== '';
  const activeFilterCount = () => (searchTerm ? 1 : 0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    router.get(route('products.index'), { 
      page: 1,
      search: searchTerm || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    router.get(route('products.index'), { 
      sort_field: field, 
      sort_direction: direction, 
      page: 1,
      search: searchTerm || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleAction = (action: string, item: any) => {
    setCurrentItem(item);
    switch (action) {
      case 'view':
        setFormMode('view');
        setIsFormModalOpen(true);
        break;
      case 'edit':
        setFormMode('edit');
        setIsFormModalOpen(true);
        break;
      case 'delete':
        setIsDeleteModalOpen(true);
        break;
      case 'toggle-status':
        handleToggleStatus(item);
        break;
    }
  };

  const handleAddNew = () => {
    setCurrentItem(null);
    setFormMode('create');
    setIsFormModalOpen(true);
  };

  const handleFormSubmit = (formData: any) => {
    if (formMode === 'create') {
      toast.loading(t('Creating product...'));
      router.post(route('products.store'), formData, {
        onSuccess: (page) => {
          setIsFormModalOpen(false);
          toast.dismiss();
          if (page.props.flash.success) {
            toast.success(t(page.props.flash.success));
          } else if (page.props.flash.error) {
            toast.error(t(page.props.flash.error));
          }
        },
        onError: (errors) => {
          toast.dismiss();
          if (typeof errors === 'string') {
            toast.error(errors);
          } else {
            toast.error(t('Failed to create product') + `: ${Object.values(errors).join(', ')}`);
          }
        }
      });
    } else if (formMode === 'edit') {
      toast.loading(t('Updating product...'));
      router.put(route('products.update', currentItem.id), formData, {
        onSuccess: (page) => {
          setIsFormModalOpen(false);
          toast.dismiss();
          if (page.props.flash.success) {
            toast.success(t(page.props.flash.success));
          } else if (page.props.flash.error) {
            toast.error(t(page.props.flash.error));
          }
        },
        onError: (errors) => {
          toast.dismiss();
          if (typeof errors === 'string') {
            toast.error(errors);
          } else {
            toast.error(t('Failed to update product') + `: ${Object.values(errors).join(', ')}`);
          }
        }
      });
    }
  };

  const handleDeleteConfirm = () => {
    toast.loading(t('Deleting product...'));
    router.delete(route('products.destroy', currentItem.id), {
      onSuccess: (page) => {
        setIsDeleteModalOpen(false);
        toast.dismiss();
        if (page.props.flash.success) {
          toast.success(t(page.props.flash.success));
        } else if (page.props.flash.error) {
          toast.error(t(page.props.flash.error));
        }
      },
      onError: (errors) => {
        toast.dismiss();
        if (typeof errors === 'string') {
          toast.error(errors);
        } else {
          toast.error(t('Failed to delete product') + `: ${Object.values(errors).join(', ')}`);
        }
      }
    });
  };

  const handleToggleStatus = (product: any) => {
    const newStatus = product.status === 'active' ? 'inactive' : 'active';
    toast.loading(`${newStatus === 'active' ? t('Activating') : t('Deactivating')} product...`);
    router.put(route('products.toggle-status', product.id), {}, {
      onSuccess: (page) => {
        toast.dismiss();
        if (page.props.flash.success) {
          toast.success(t(page.props.flash.success));
        } else if (page.props.flash.error) {
          toast.error(t(page.props.flash.error));
        }
      },
      onError: (errors) => {
        toast.dismiss();
        if (typeof errors === 'string') {
          toast.error(errors);
        } else {
          toast.error(t('Failed to update product status') + `: ${Object.values(errors).join(', ')}`);
        }
      }
    });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setShowFilters(false);
    router.get(route('products.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  useEffect(() => {
    // Generate barcodes after component mounts and data is available
    if (products?.data && typeof window !== 'undefined') {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js';
      script.onload = () => {
        setTimeout(() => {
          products.data.forEach((product: any) => {
            const element = document.getElementById(`barcode-${product.id}`);
            let barcodeValue = product[barcodeField] || product.sku;
            
            // Use original value for barcode generation
            if (barcodeField === 'name') {
              barcodeValue = product.name;
            } else if (barcodeField === 'id') {
              barcodeValue = `PRD${String(product.id).padStart(6, '0')}`;
            }
            
            if (element && window.JsBarcode && barcodeValue) {
              try {
                window.JsBarcode(element, barcodeValue, {
                  format: "CODE128",
                  width: 2,
                  height: 40,
                  displayValue: false
                });
              } catch (e) {
                console.error('Barcode generation failed for', barcodeValue, e);
              }
            }
          });
        }, 100);
      };
      
      if (!document.querySelector('script[src*="jsbarcode"]')) {
        document.head.appendChild(script);
      } else {
        script.onload();
      }
      
      return () => {
        const existingScript = document.querySelector('script[src*="jsbarcode"]');
        if (existingScript && existingScript.parentNode) {
          existingScript.parentNode.removeChild(existingScript);
        }
      };
    }
  }, [products?.data, barcodeField]);

  const pageActions = [];
  if (hasPermission(permissions, 'create-products')) {
    pageActions.push({
      label: t('Add Product'),
      icon: <Plus className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleAddNew()
    });
  }

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Product Management'), href: route('products.index') },
    { title: t('Products') }
  ];

  const columns = [
    { 
      key: 'image', 
      label: t('Image'), 
      render: (value: string) => value ? (
        <img src={value} alt="Product" className="w-10 h-10 object-cover rounded" />
      ) : (
       <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-500"> <img src='https://placehold.co/100x100?text=No+Image' alt="" className="w-10 h-10 object-cover rounded" /></div>
      
      )
    },
    { 
      key: 'name', 
      label: t('Name'), 
      sortable: true,
      render: (value: string, row: any) => (
        <button
          onClick={() => handleAction('view', row)}
          className="text-blue-600 hover:text-primary font-medium"
        >
          {value}
        </button>
      )
    },
    { key: 'sku', label: t('SKU'), sortable: true },
    { key: 'category', label: t('Category'), render: (value: any) => value?.name || '-' },
    { key: 'brand', label: t('Brand'), render: (value: any) => value?.name || '-' },
    { key: 'selling_price', label: t('Price'), sortable: true, render: (value: number) => window.appSettings.formatCurrency(value) },
    { 
      key: 'stock_quantity', 
      label: t('Stock'), 
      sortable: true,
      render: (value: number, row: any) => (
        <span className={row.stock_quantity <= row.min_stock_level ? 'text-red-600 font-semibold' : ''}>
          {value}
        </span>
      )
    },
    { 
      key: 'barcode', 
      label: t('Barcode'), 
      render: (value: any, row: any) => {
        let displayValue = row.sku;
        
        if (barcodeField === 'name') {
          displayValue = row.name;
        } else if (barcodeField === 'id') {
          displayValue = `PRD${String(row.id).padStart(6, '0')}`;
        }
        return (
          <div className="flex flex-col items-center">
            <svg id={`barcode-${row.id}`} className="h-8"></svg>
            <span className="text-xs text-gray-500 mt-1">{displayValue}</span>
          </div>
        );
      }
    },
    {
      key: 'status',
      label: t('Status'),
      render: (value: string) => (
        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${value === 'active'
          ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20'
          : 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20'
          }`}>
          {value === 'active' ? t('Active') : t('Inactive')}
        </span>
      )
    }
  ];

  const actions = [
    { label: t('View'), icon: 'Eye', action: 'view', className: 'text-blue-500', requiredPermission: 'view-products' },
    { label: t('Edit'), icon: 'Edit', action: 'edit', className: 'text-amber-500', requiredPermission: 'edit-products' },
    { label: t('Toggle Status'), icon: (item: any) => item.status === 'active' ? 'Lock' : 'Unlock', action: 'toggle-status', className: 'text-amber-500', requiredPermission: 'manage-product-status' },
    { label: t('Delete'), icon: 'Trash2', action: 'delete', className: 'text-red-500', requiredPermission: 'delete-products' }
  ];

  return (
    <PageTemplate title={t("Product Management")} url="/products" actions={pageActions} breadcrumbs={breadcrumbs} noPadding>
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow mb-4 p-4">
        <SearchAndFilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          onSearch={handleSearch}
          filters={[]}
          showFilters={showFilters}
          setShowFilters={setShowFilters}
          hasActiveFilters={hasActiveFilters}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          onApplyFilters={applyFilters}
          currentPerPage={pageFilters.per_page?.toString() || "10"}
          onPerPageChange={(value) => {
            router.get(route('products.index'), { 
              page: 1, 
              per_page: parseInt(value),
              search: searchTerm || undefined
            }, { preserveState: true, preserveScroll: true });
          }}
          showViewToggle={true}
          activeView={activeView}
          onViewChange={setActiveView}
          customActions={hasPermission(permissions, 'view-products') ? [
            {
              label: t('Print Barcode'),
              icon: <QrCode className="h-4 w-4" />,
              onClick: () => router.get(route('barcode-print.index'))
            },
            {
              label: (
                <div className="flex items-center space-x-2">
                  <span>{t('Barcode Setting')}</span>
                  <select 
                    value={barcodeField} 
                    onChange={(e) => setBarcodeField(e.target.value)}
                    className="text-xs border border-gray-300 rounded px-1 py-0.5 bg-white"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="sku">{t('SKU')}</option>
                    <option value="name">{t('Name')}</option>
                    <option value="id">{t('ID')}</option>
                  </select>
                </div>
              ),
              onClick: () => {}
            }
          ] : []}
        />
      </div>

      {activeView === 'list' ? (
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden">
          <CrudTable
            columns={columns}
            actions={actions}
            data={products?.data || []}
            from={products?.from || 1}
            onAction={handleAction}
            sortField={pageFilters.sort_field}
            sortDirection={pageFilters.sort_direction}
            onSort={handleSort}
            permissions={permissions}
            entityPermissions={{
              view: 'view-products',
              create: 'create-products',
              edit: 'edit-products',
              delete: 'delete-products'
            }}
          />

          <Pagination
            from={products?.from || 0}
            to={products?.to || 0}
            total={products?.total || 0}
            links={products?.links}
            entityName={t("products")}
            onPageChange={(url) => router.get(url)}
          />
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {products?.data?.map((product: any) => (
              <Card key={product.id} className="bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <div className="mb-3">
                        {product.image ? (
                          <img src={product.image} alt={product.name} className="w-16 h-16 object-cover rounded" />
                        ) : (
                          <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-500">{t('No Image')}</div>
                                                  )}
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{product.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{product.sku}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{window.appSettings.formatCurrency(product.selling_price)}</p>
                      <div className="flex items-center">
                        <div className={`h-2 w-2 rounded-full mr-2 ${
                          product.status === 'active' ? 'bg-green-500' : 'bg-gray-400'
                        }`}></div>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {product.status === 'active' ? t('Active') : t('Inactive')}
                        </span>
                      </div>
                    </div>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48 z-50" sideOffset={5}>
                        {hasPermission(permissions, 'view-products') && (
                          <DropdownMenuItem onClick={() => handleAction('view', product)}>
                            <Eye className="h-4 w-4 mr-2" />
                            <span>{t('View Product')}</span>
                          </DropdownMenuItem>
                        )}
                        {hasPermission(permissions, 'manage-product-status') && (
                          <DropdownMenuItem onClick={() => handleAction('toggle-status', product)}>
                            {product.status === 'active' ? 
                              <Lock className="h-4 w-4 mr-2" /> : 
                              <Unlock className="h-4 w-4 mr-2" />
                            }
                            <span>{product.status === 'active' ? t('Disable Product') : t('Enable Product')}</span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {hasPermission(permissions, 'edit-products') && (
                          <DropdownMenuItem onClick={() => handleAction('edit', product)} className="text-amber-600">
                            <Edit className="h-4 w-4 mr-2" />
                            <span>{t('Edit')}</span>
                          </DropdownMenuItem>
                        )}
                        {hasPermission(permissions, 'delete-products') && (
                          <DropdownMenuItem onClick={() => handleAction('delete', product)} className="text-rose-600">
                            <Trash2 className="h-4 w-4 mr-2" />
                            <span>{t('Delete')}</span>
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  
                  <div className="flex gap-2">
                    {hasPermission(permissions, 'edit-products') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('edit', product)} className="flex-1">
                        <Edit className="h-4 w-4 mr-2" />
                        {t('Edit')}
                      </Button>
                    )}
                    {hasPermission(permissions, 'view-products') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('view', product)} className="flex-1">
                        <Eye className="h-4 w-4 mr-2" />
                        {t('View')}
                      </Button>
                    )}
                    {hasPermission(permissions, 'delete-products') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('delete', product)} className="flex-1">
                        <Trash2 className="h-4 w-4 mr-2" />
                        {t('Delete')}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          
          <div className="mt-6 bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden">
            <Pagination
              from={products?.from || 0}
              to={products?.to || 0}
              total={products?.total || 0}
              links={products?.links}
              entityName={t("products")}
              onPageChange={(url) => router.get(url)}
            />
          </div>
        </div>
      )}

      <CrudFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleFormSubmit}
        formConfig={{
          fields: [
            { name: 'name', label: t('Product Name'), type: 'text', required: true },
            { name: 'sku', label: t('SKU'), type: 'text', required: true },
            { name: 'description', label: t('Description'), type: 'textarea' },
            { name: 'category_id', label: t('Category'), type: 'select', required: true, options: categories?.map((cat: any) => ({ value: cat.id, label: cat.name })) || [] },
            { name: 'brand_id', label: t('Brand'), type: 'select', required: true, options: brands?.map((brand: any) => ({ value: brand.id, label: brand.name })) || [] },
            { name: 'unit_id', label: t('Unit'), type: 'select', required: true, options: units?.map((unit: any) => ({ value: unit.id, label: unit.name })) || [] },
            { name: 'purchase_price', label: t('Purchase Price'), type: 'number', required: true, step: '0.01', min: '0' },
            { name: 'selling_price', label: t('Selling Price'), type: 'number', required: true, step: '0.01', min: '0' },
            { name: 'stock_quantity', label: t('Stock Quantity'), type: 'number', required: true, min: '0' },
            { name: 'min_stock_level', label: t('Min Stock Level'), type: 'number', required: true, min: '0' },
            { name: 'tax_ids', label: t('Taxes'), type: 'multi-select', options: taxes?.map((tax: any) => ({ value: tax.id, label: `${tax.name} (${tax.type === 'percentage' ? tax.rate + '%' : '$' + tax.rate})` })) || [] },
            { name: 'image', label: t('Image'), type: 'media-picker' },
            { name: 'status', label: t('Status'), type: 'select', options: [{ value: 'active', label: t('Active') }, { value: 'inactive', label: t('Inactive') }], defaultValue: 'active' }
          ],
          modalSize: 'xl'
        }}
        initialData={currentItem ? {
          ...currentItem,
          tax_ids: currentItem.taxes?.map((tax: any) => tax.id) || []
        } : null}
        title={formMode === 'create' ? t('Add New Product') : formMode === 'edit' ? t('Edit Product') : t('View Product')}
        mode={formMode}
      />

      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentItem?.name || ''}
        entityName="product"
      />
    </PageTemplate>
  );
}