import { useState } from 'react';
import { PageTemplate } from '@/components/page-template';
import { usePage, router } from '@inertiajs/react';
import { Plus, Eye, Edit, Trash2, MoreHorizontal } from 'lucide-react';
import { hasPermission } from '@/utils/authorization';
import { CrudTable } from '@/components/CrudTable';
import { CrudFormModal } from '@/components/CrudFormModal';
import { CrudDeleteModal } from '@/components/CrudDeleteModal';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';
import { Pagination } from '@/components/ui/pagination';
import { SearchAndFilterBar } from '@/components/ui/search-and-filter-bar';

export default function Purchases() {
  const { t } = useTranslation();
  const { auth, purchases, vendors, products, filters: pageFilters = {} } = usePage().props as any;
  const permissions = auth?.permissions || [];


  const [searchTerm, setSearchTerm] = useState(pageFilters.search || '');
  const [showFilters, setShowFilters] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'view'>('create');

  const hasActiveFilters = () => searchTerm !== '';
  const activeFilterCount = () => (searchTerm ? 1 : 0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    router.get(route('purchases.index'), { 
      page: 1,
      search: searchTerm || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    router.get(route('purchases.index'), { 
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
    // Transform multiple products to items format
    if (formData.product_ids) {
      const selectedProductIds = Array.isArray(formData.product_ids) ? formData.product_ids : [formData.product_ids];
      const quantities = formData.quantities || {};
      
      formData.items = selectedProductIds.map((productId: string) => {
        const product = products?.find((p: any) => p.id == productId);
        const unitPrice = product?.purchase_price || 0;
        const quantity = quantities[productId] || 1;
        
        return {
          product_id: parseInt(productId),
          quantity: quantity,
          unit_price: unitPrice,
          total_price: unitPrice * quantity
        };
      });
      
      delete formData.product_ids;
      delete formData.quantities;
    }
    
    // Set discount amount to 0
    formData.discount_amount = 0;

    if (formMode === 'create') {
      toast.loading(t('Creating purchase...'));
      router.post(route('purchases.store'), formData, {
        onSuccess: () => {
          setIsFormModalOpen(false);
          toast.dismiss();
          toast.success(t('Purchase created successfully'));
        },
        onError: (errors) => {
          toast.dismiss();
          toast.error(t('Failed to create purchase') + `: ${Object.values(errors).join(', ')}`);
        }
      });
    } else if (formMode === 'edit') {
      toast.loading(t('Updating purchase...'));
      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
      fetch(route("purchases.update", currentItem.id), {
        method: 'PUT',
        headers: {
          'X-CSRF-TOKEN': csrfToken,
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify(formData)
      })
        .then(async response => {
          toast.dismiss();
          const data = await response.json();
          if (response.ok) {
            setIsFormModalOpen(false);
            toast.success(data.message || t('Purchase updated successfully'));
            router.reload();
          } else {
            toast.error(data.message || t('Failed to update purchase'));
          }
        })
        .catch(error => {
          toast.dismiss();
          toast.error(error.message || t('Failed to update purchase'));
        });
    }
  };

  const handleDeleteConfirm = () => {
    toast.loading(t('Deleting purchase...'));
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    fetch(route("purchases.destroy", currentItem.id), {
      method: 'DELETE',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      }
    })
      .then(async response => {
        toast.dismiss();
        setIsDeleteModalOpen(false);
        const data = await response.json();
        if (response.ok) {
          toast.success(data.message || t('Purchase deleted successfully'));
          router.reload();
        } else {
          toast.error(data.message || t('Failed to delete purchase'));
        }
      })
      .catch(error => {
        toast.dismiss();
        setIsDeleteModalOpen(false);
        toast.error(error.message || t('Failed to delete purchase'));
      });
  };



  const handleToggleStatus = (purchase: any) => {
    const newStatus = purchase.status === 'active' ? 'inactive' : 'active';
    toast.loading(`${newStatus === 'active' ? t('Activating') : t('Deactivating')} ${t('purchase')}...`);
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    fetch(route('purchases.toggle-status', purchase.id), {
      method: 'PUT',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify({})
    })
      .then(async response => {
        toast.dismiss();
        const data = await response.json();
        if (response.ok) {
          toast.success(data.message || `${t('Purchase')} ${newStatus === 'active' ? t('activated') : t('deactivated')} ${t('successfully')}`);
          router.reload();
        } else {
          toast.error(data.message || t('Failed to update purchase status'));
        }
      })
      .catch(error => {
        toast.dismiss();
        toast.error(error.message || t('Failed to update purchase status'));
      });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setShowFilters(false);
    router.get(route('purchases.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const pageActions = [];
  if (hasPermission(permissions, 'create-purchases')) {
    pageActions.push({
      label: t('Add Purchase'),
      icon: <Plus className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleAddNew()
    });
  }

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Purchase Management'), href: route('purchases.index') },
    { title: t('Purchases') }
  ];

  const columns = [
    { 
      key: 'purchase_number', 
      label: t('Purchase Number'), 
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
    { key: 'vendor', label: t('Vendor'), render: (value: any) => value?.name || '-' },
    { 
      key: 'products', 
      label: t('Products'), 
      render: (value: any, row: any) => {
        if (!row.items || row.items.length === 0) return '-';
        return row.items.map((item: any) => item.product?.name).filter(Boolean).join(', ') || '-';
      }
    },
    { 
      key: 'total_items', 
      label: t('Total Items'), 
      render: (value: any, row: any) => {
        if (!row.items || row.items.length === 0) return '0';
        return row.items.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0);
      }
    },

    { key: 'total_amount', label: t('Total Amount'), sortable: true, render: (value: number) => window.appSettings.formatCurrency(value || 0) },
    { key: 'purchase_date', label: t('Purchase Date'), sortable: true, render: (value: string) => window.appSettings?.formatDateTime(value, false) || new Date(value).toLocaleDateString() },
    {
      key: 'status',
      label: t('Status'),
      render: (value: string) => (
        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${
          value === 'active' ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' :
          'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20'
        }`}>
          {value === 'active' ? t('Active') : t('Inactive')}
        </span>
      )
    }
  ];

  const actions = [
    { label: t('View'), icon: 'Eye', action: 'view', className: 'text-blue-500', requiredPermission: 'view-purchases' },
    { label: t('Edit'), icon: 'Edit', action: 'edit', className: 'text-amber-500', requiredPermission: 'edit-purchases' },
    { label: t('Toggle Status'), icon: (item: any) => item.status === 'active' ? 'Lock' : 'Unlock', action: 'toggle-status', className: 'text-amber-500', requiredPermission: 'manage-purchase-status' },
    { label: t('Delete'), icon: 'Trash2', action: 'delete', className: 'text-red-500', requiredPermission: 'delete-purchases' }
  ];

  return (
    <PageTemplate title={t("Purchase Management")} url="/purchases" actions={pageActions} breadcrumbs={breadcrumbs} noPadding>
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
            router.get(route('purchases.index'), { 
              page: 1, 
              per_page: parseInt(value),
              search: searchTerm || undefined
            }, { preserveState: true, preserveScroll: true });
          }}

        />
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden">
        <CrudTable
          columns={columns}
          actions={actions}
          data={purchases?.data || []}
          from={purchases?.from || 1}
          onAction={handleAction}
          sortField={pageFilters.sort_field}
          sortDirection={pageFilters.sort_direction}
          onSort={handleSort}
          permissions={permissions}
          entityPermissions={{
            view: 'view-purchases',
            create: 'create-purchases',
            edit: 'edit-purchases',
            delete: 'delete-purchases'
          }}
        />

        <Pagination
          from={purchases?.from || 0}
          to={purchases?.to || 0}
          total={purchases?.total || 0}
          links={purchases?.links || []}
          entityName={t("purchases")}
          onPageChange={(url) => router.get(url)}
        />
      </div>

      <CrudFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleFormSubmit}
        formConfig={{
          fields: [
            { name: 'vendor_id', label: t('Vendor'), type: 'select', required: true, options: vendors?.map((vendor: any) => ({ value: vendor.id, label: vendor.name })) || [] },
            { name: 'purchase_date', label: t('Purchase Date'), type: 'date', required: true },
            { name: 'product_ids', label: t('Products'), type: 'multi-select', required: true, options: products?.map((product: any) => ({ value: product.id.toString(), label: `${product.name} - $${product.purchase_price}` })) || [] },
            { 
              name: 'quantities', 
              label: t('Quantities'), 
              type: 'custom',
              render: (field: any, formData: any, handleChange: any, mode: string) => {
                const selectedProducts = formData.product_ids || [];
                const quantities = formData.quantities || {};
                
                if (selectedProducts.length === 0) {
                  return <div className="text-gray-500 text-sm">{t('Select products first to set quantities')}</div>;
                }
                
                return (
                  <div className="space-y-3">
                    {selectedProducts.map((productId: string) => {
                      const product = products?.find((p: any) => p.id == productId);
                      if (!product) return null;
                      
                      return (
                        <div key={productId} className="flex items-center gap-3 p-3 border rounded">
                          <div className="flex-1">
                            <span className="font-medium">{product.name}</span>
                            <span className="text-sm text-gray-500 ml-2">${product.purchase_price}</span>
                          </div>
                          <div className="w-24">
                            {mode === 'view' ? (
                              <div className="px-2 py-1 bg-gray-50 border rounded text-center">
                                {quantities[productId] || 1}
                              </div>
                            ) : (
                              <input
                                type="number"
                                min="1"
                                value={quantities[productId] || 1}
                                onChange={(e) => {
                                  const newQuantities = { ...quantities, [productId]: parseInt(e.target.value) || 1 };
                                  handleChange('quantities', newQuantities);
                                }}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-center"
                                placeholder="Qty"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              }
            },
            { name: 'notes', label: t('Notes'), type: 'textarea' }
          ],
          modalSize: 'xl'
        }}
        initialData={currentItem ? {
          ...currentItem,
          product_ids: currentItem.items?.map((item: any) => item.product_id.toString()) || [],
          quantities: currentItem.items?.reduce((acc: any, item: any) => {
            acc[item.product_id.toString()] = item.quantity;
            return acc;
          }, {}) || {}
        } : null}
        title={formMode === 'create' ? t('Add New Purchase') : formMode === 'edit' ? t('Edit Purchase') : t('View Purchase')}
        mode={formMode}
      />

      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentItem?.purchase_number || ''}
        entityName="purchase"
      />
    </PageTemplate>
  );
}