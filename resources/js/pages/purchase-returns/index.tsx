import { useState } from 'react';
import { PageTemplate } from '@/components/page-template';
import { usePage, router } from '@inertiajs/react';
import { Plus, Eye, CheckCircle, XCircle } from 'lucide-react';
import { hasPermission } from '@/utils/authorization';
import { CrudTable } from '@/components/CrudTable';
import { CrudFormModal } from '@/components/CrudFormModal';
import { CrudDeleteModal } from '@/components/CrudDeleteModal';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';
import { Pagination } from '@/components/ui/pagination';
import { SearchAndFilterBar } from '@/components/ui/search-and-filter-bar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function PurchaseReturns() {
  const { t } = useTranslation();
  const { auth, purchaseReturns, purchases, vendors, branches, filters: pageFilters = {} } = usePage().props as any;
  const permissions = auth?.permissions || [];

  const [searchTerm, setSearchTerm] = useState(pageFilters.search || '');
  const [statusFilter, setStatusFilter] = useState(pageFilters.status || '');
  const [showFilters, setShowFilters] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'view'>('create');

  const hasActiveFilters = () => searchTerm !== '' || statusFilter !== '';
  const activeFilterCount = () => (searchTerm ? 1 : 0) + (statusFilter ? 1 : 0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    router.get(route('purchase-returns.index'), { 
      page: 1,
      search: searchTerm || undefined,
      status: statusFilter || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    router.get(route('purchase-returns.index'), { 
      sort_field: field, 
      sort_direction: direction, 
      page: 1,
      search: searchTerm || undefined,
      status: statusFilter || undefined,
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
      case 'approve':
        handleApprove(item);
        break;
      case 'reject':
        handleReject(item);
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
      toast.loading(t('Creating purchase return...'));
      router.post(route('purchase-returns.store'), formData, {
        onSuccess: (page) => {
          toast.dismiss();
          setIsFormModalOpen(false);
          if (page.props.flash?.success) {
            toast.success(page.props.flash.success);
          }
          router.reload();
        },
        onError: (errors) => {
          toast.dismiss();
          if (typeof errors === 'string') {
            toast.error(errors);
          } else if (errors.message) {
            toast.error(errors.message);
          } else {
            toast.error(t('Network error occurred'));
          }
        }
      });
    } else if (formMode === 'edit') {
      toast.loading(t('Updating purchase return...'));
      router.put(route('purchase-returns.update', currentItem.id), formData, {
        onSuccess: (page) => {
          toast.dismiss();
          setIsFormModalOpen(false);
          if (page.props.flash?.success) {
            toast.success(page.props.flash.success);
          }
          router.reload();
        },
        onError: (errors) => {
          toast.dismiss();
          if (typeof errors === 'string') {
            toast.error(errors);
          } else if (errors.message) {
            toast.error(errors.message);
          } else {
            toast.error(t('Network error occurred'));
          }
        }
      });
    }
  };

  const handleDeleteConfirm = () => {
    toast.loading(t('Deleting purchase return...'));
    router.delete(route('purchase-returns.destroy', currentItem.id), {
      onSuccess: (page) => {
        toast.dismiss();
        setIsDeleteModalOpen(false);
        if (page.props.flash?.success) {
          toast.success(page.props.flash.success);
        }
        router.reload();
      },
      onError: (errors) => {
        toast.dismiss();
        setIsDeleteModalOpen(false);
        if (typeof errors === 'string') {
          toast.error(errors);
        } else {
          toast.error(t('Network error occurred'));
        }
      }
    });
  };

  const handleApprove = (item: any) => {
    toast.loading(t('Approving purchase return...'));
    router.post(route('purchase-returns.approve', item.id), {}, {
      onSuccess: (page) => {
        toast.dismiss();
        if (page.props.flash?.success) {
          toast.success(page.props.flash.success);
        }
        router.reload();
      },
      onError: (errors) => {
        toast.dismiss();
        if (typeof errors === 'string') {
          toast.error(errors);
        } else {
          toast.error(t('Network error occurred'));
        }
      }
    });
  };

  const handleReject = (item: any) => {
    toast.loading(t('Rejecting purchase return...'));
    router.post(route('purchase-returns.reject', item.id), {}, {
      onSuccess: (page) => {
        toast.dismiss();
        if (page.props.flash?.success) {
          toast.success(page.props.flash.success);
        }
        router.reload();
      },
      onError: (errors) => {
        toast.dismiss();
        if (typeof errors === 'string') {
          toast.error(errors);
        } else {
          toast.error(t('Network error occurred'));
        }
      }
    });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setShowFilters(false);
    router.get(route('purchase-returns.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const pageActions = [];
  if (hasPermission(permissions, 'create-purchase-returns')) {
    pageActions.push({
      label: t('Add Purchase Return'),
      icon: <Plus className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleAddNew()
    });
  }

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Purchase Management'), href: route('purchases.index') },
    { title: t('Purchase Returns') }
  ];

  const columns = [
    { 
      key: 'return_number', 
      label: t('Return Number'), 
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
    { key: 'purchase', label: t('Purchase Number'), render: (value: any) => value?.purchase_number || '-' },
    { key: 'vendor', label: t('Vendor'), render: (value: any) => value?.name || '-' },
    { key: 'branch', label: t('Branch'), render: (value: any) => value?.name || '-' },
    { key: 'return_date', label: t('Return Date'), sortable: true, render: (value: string) => window.appSettings?.formatDateTime(value, false) || new Date(value).toLocaleDateString() },
    {
      key: 'status',
      label: t('Status'),
      render: (value: string) => (
        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${
          value === 'approved' ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' :
          value === 'rejected' ? 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20' :
          'bg-yellow-50 text-yellow-700 ring-1 ring-inset ring-yellow-600/20'
        }`}>
          {value === 'approved' ? t('Approved') : value === 'rejected' ? t('Rejected') : t('Pending')}
        </span>
      )
    },
    { key: 'grand_total', label: t('Total Amount'), sortable: true, render: (value: number) => window.appSettings.formatCurrency(value || 0) },
    { key: 'creator', label: t('Created By'), render: (value: any) => value?.name || '-' }
  ];

  const actions = [
    { label: t('View'), icon: 'Eye', action: 'view', className: 'text-blue-500', requiredPermission: 'view-purchase-returns' },
    { 
      label: t('Edit'), 
      icon: 'Edit', 
      action: 'edit', 
      className: 'text-amber-500', 
      requiredPermission: 'edit-purchase-returns',
      condition: (item: any) => item.status === 'pending' || item.status === 'rejected' || item.status === 'approved'
    },
    { 
      label: t('Delete'), 
      icon: 'Trash2', 
      action: 'delete', 
      className: 'text-red-500', 
      requiredPermission: 'delete-purchase-returns'
    },
    { 
      label: t('Approve'), 
      icon: 'CheckCircle', 
      action: 'approve', 
      className: 'text-green-500', 
      requiredPermission: 'approve-purchase-returns',
      condition: (item: any) => item.status === 'pending'
    },
    { 
      label: t('Reject'), 
      icon: 'XCircle', 
      action: 'reject', 
      className: 'text-red-500', 
      requiredPermission: 'reject-purchase-returns',
      condition: (item: any) => item.status === 'pending'
    }
  ];

  const filterOptions = [
    {
      name: 'status',
      label: t('Status'),
      type: 'select',
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { value: '', label: t('All Status') },
        { value: 'pending', label: t('Pending') },
        { value: 'approved', label: t('Approved') },
        { value: 'rejected', label: t('Rejected') }
      ]
    }
  ];

  return (
    <PageTemplate title={t("Purchase Returns")} url="/purchase-returns" actions={pageActions} breadcrumbs={breadcrumbs} noPadding>
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow mb-4 p-4">
        <SearchAndFilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          onSearch={handleSearch}
          filters={filterOptions}
          showFilters={showFilters}
          setShowFilters={setShowFilters}
          hasActiveFilters={hasActiveFilters}
          activeFilterCount={activeFilterCount}
          onResetFilters={handleResetFilters}
          onApplyFilters={applyFilters}
          currentPerPage={pageFilters.per_page?.toString() || "10"}
          onPerPageChange={(value) => {
            router.get(route('purchase-returns.index'), { 
              page: 1, 
              per_page: parseInt(value),
              search: searchTerm || undefined,
              status: statusFilter || undefined
            }, { preserveState: true, preserveScroll: true });
          }}
        />
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden">
        <CrudTable
          columns={columns}
          actions={actions}
          data={purchaseReturns?.data || []}
          from={purchaseReturns?.from || 1}
          onAction={handleAction}
          sortField={pageFilters.sort_field}
          sortDirection={pageFilters.sort_direction}
          onSort={handleSort}
          permissions={permissions}
          entityPermissions={{
            view: 'view-purchase-returns',
            create: 'create-purchase-returns',
            edit: 'edit-purchase-returns',
            delete: 'delete-purchase-returns'
          }}
        />

        <Pagination
          from={purchaseReturns?.from || 0}
          to={purchaseReturns?.to || 0}
          total={purchaseReturns?.total || 0}
          links={purchaseReturns?.links || []}
          entityName={t("purchase returns")}
          onPageChange={(url) => router.get(url)}
        />
      </div>

      <CrudFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleFormSubmit}
        formConfig={{
          fields: (formMode === 'edit' && (currentItem?.status === 'rejected' || currentItem?.status === 'approved')) ? [
            { name: 'status', label: t('Status'), type: 'select', required: true, options: [
              { value: 'approved', label: t('Approved') },
              { value: 'rejected', label: t('Rejected') }
            ]}
          ] : [
            { name: 'purchase_id', label: t('Purchase'), type: 'select', required: true, options: purchases?.map((purchase: any) => ({ value: purchase.id, label: `${purchase.purchase_number} - ${purchase.vendor?.name}` })) || [] },
            { name: 'branch_id', label: t('Branch'), type: 'select', required: true, options: branches?.map((branch: any) => ({ value: branch.id, label: branch.name })) || [] },
            { name: 'return_date', label: t('Return Date'), type: 'date', required: true },
            { name: 'reason', label: t('Reason'), type: 'text' },
            { 
              name: 'items', 
              label: t('Return Items'), 
              type: 'custom',
              render: (field: any, formData: any, handleChange: any, mode: string) => {
                const selectedPurchase = purchases?.find((p: any) => p.id == formData.purchase_id);
                const items = formData.items || [];
                
                if (!selectedPurchase) {
                  return <div className="text-gray-500 text-sm">{t('Select a purchase first to add items')}</div>;
                }
                
                const addItem = (purchaseItem: any) => {
                  const existingIndex = items.findIndex((item: any) => item.purchase_item_id === purchaseItem.id);
                  if (existingIndex >= 0) return;
                  
                  const newItem = {
                    product_id: purchaseItem.product_id,
                    purchase_item_id: purchaseItem.id,
                    product_name: purchaseItem.product?.name || 'Unknown Product',
                    quantity: 1,
                    max_quantity: purchaseItem.quantity,
                    unit_price: purchaseItem.unit_price,
                    tax_rate: purchaseItem.tax_rate || 0
                  };
                  
                  handleChange('items', [...items, newItem]);
                };
                
                const updateItem = (index: number, field: string, value: any) => {
                  const updatedItems = [...items];
                  updatedItems[index][field] = value;
                  handleChange('items', updatedItems);
                };
                
                const removeItem = (index: number) => {
                  const updatedItems = items.filter((_: any, i: number) => i !== index);
                  handleChange('items', updatedItems);
                };
                
                return (
                  <div className="space-y-4">
                    {selectedPurchase.items && selectedPurchase.items.length > 0 && mode !== 'view' && (
                      <div>
                        <h4 className="font-medium mb-2">{t('Available Items')}</h4>
                        <div className="space-y-2 max-h-32 overflow-y-auto">
                          {selectedPurchase.items.map((purchaseItem: any) => (
                            <div key={purchaseItem.id} className="flex items-center justify-between p-2 border rounded text-sm">
                              <div>
                                <span className="font-medium">{purchaseItem.product?.name || 'Unknown'}</span>
                                <span className="text-gray-500 ml-2">Qty: {purchaseItem.quantity}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => addItem(purchaseItem)}
                                disabled={items.some((item: any) => item.purchase_item_id === purchaseItem.id)}
                                className="px-2 py-1 bg-blue-500 text-white rounded text-xs disabled:bg-gray-300"
                              >
                                {t('Add')}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {items.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">{t('Return Items')}</h4>
                        <div className="space-y-2">
                          {items.map((item: any, index: number) => (
                            <div key={index} className="flex items-center gap-2 p-2 border rounded">
                              <div className="flex-1">
                                <div className="font-medium text-sm">{item.product_name}</div>
                                <div className="text-xs text-gray-500">Max: {item.max_quantity}</div>
                              </div>
                              <input
                                type="number"
                                min="1"
                                max={item.max_quantity}
                                value={item.quantity}
                                onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                                className="w-16 px-2 py-1 border rounded text-sm"
                                disabled={mode === 'view'}
                              />
                              <div className="text-sm w-16 text-right">
                                ${(item.quantity * item.unit_price).toFixed(2)}
                              </div>
                              {mode !== 'view' && (
                                <button
                                  type="button"
                                  onClick={() => removeItem(index)}
                                  className="px-2 py-1 bg-red-500 text-white rounded text-xs"
                                >
                                  {t('Remove')}
                                </button>
                              )}
                            </div>
                          ))}
                          <div className="border-t pt-2">
                            <div className="flex justify-between font-medium">
                              <span>{t('Total')}:</span>
                              <span>${items.reduce((sum: number, item: any) => sum + (item.quantity * item.unit_price), 0).toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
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
          items: currentItem.items?.map((item: any) => ({
            product_id: item.product_id,
            purchase_item_id: item.purchase_item_id,
            product_name: item.product?.name || 'Unknown Product',
            quantity: item.quantity,
            max_quantity: item.quantity, // For view mode
            unit_price: item.unit_price,
            tax_rate: item.tax_rate
          })) || []
        } : null}
        title={formMode === 'create' ? t('Add New Purchase Return') : formMode === 'edit' ? t('Edit Purchase Return') : t('View Purchase Return')}
        mode={formMode}
      />

      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentItem?.return_number || ''}
        entityName="purchase return"
      />
    </PageTemplate>
  );
}