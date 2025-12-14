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

export default function SaleReturns() {
  const { t } = useTranslation();
  const { auth, saleReturns, sales, customers, branches, filters: pageFilters = {} } = usePage().props as any;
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
    router.get(route('sale-returns.index'), { 
      page: 1,
      search: searchTerm || undefined,
      status: statusFilter || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    router.get(route('sale-returns.index'), { 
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
      toast.loading(t('Creating sale return...'));
      router.post(route('sale-returns.store'), formData, {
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
      toast.loading(t('Updating sale return...'));
      router.put(route('sale-returns.update', currentItem.id), formData, {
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
    toast.loading(t('Deleting sale return...'));
    router.delete(route('sale-returns.destroy', currentItem.id), {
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
    toast.loading(t('Approving sale return...'));
    router.post(route('sale-returns.approve', item.id), {}, {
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
    toast.loading(t('Rejecting sale return...'));
    router.post(route('sale-returns.reject', item.id), {}, {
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
    router.get(route('sale-returns.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const pageActions = [];
  if (hasPermission(permissions, 'create-sale-returns')) {
    pageActions.push({
      label: t('Add Sale Return'),
      icon: <Plus className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleAddNew()
    });
  }

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Sales Management'), href: route('sales.index') },
    { title: t('Sale Returns') }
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
    { key: 'sale', label: t('Sale Number'), render: (value: any) => value?.sale_number || '-' },
    { key: 'customer', label: t('Customer'), render: (value: any) => value?.name || '-' },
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
    { key: 'total_amount', label: t('Total Amount'), sortable: true, render: (value: number) => window.appSettings.formatCurrency(value || 0) },
    { key: 'creator', label: t('Created By'), render: (value: any) => value?.name || '-' }
  ];

  const actions = [
    { label: t('View'), icon: 'Eye', action: 'view', className: 'text-blue-500', requiredPermission: 'view-sale-returns' },
    { 
      label: t('Edit'), 
      icon: 'Edit', 
      action: 'edit', 
      className: 'text-amber-500', 
      requiredPermission: 'edit-sale-returns',
      condition: (item: any) => item.status === 'pending' || item.status === 'rejected' || item.status === 'approved'
    },
    { 
      label: t('Delete'), 
      icon: 'Trash2', 
      action: 'delete', 
      className: 'text-red-500', 
      requiredPermission: 'delete-sale-returns'
    },
    { 
      label: t('Approve'), 
      icon: 'CheckCircle', 
      action: 'approve', 
      className: 'text-green-500', 
      requiredPermission: 'approve-sale-returns',
      condition: (item: any) => item.status === 'pending'
    },
    { 
      label: t('Reject'), 
      icon: 'XCircle', 
      action: 'reject', 
      className: 'text-red-500', 
      requiredPermission: 'reject-sale-returns',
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
    <PageTemplate title={t("Sale Returns")} url="/sale-returns" actions={pageActions} breadcrumbs={breadcrumbs} noPadding>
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
            router.get(route('sale-returns.index'), { 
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
          data={saleReturns?.data || []}
          from={saleReturns?.from || 1}
          onAction={handleAction}
          sortField={pageFilters.sort_field}
          sortDirection={pageFilters.sort_direction}
          onSort={handleSort}
          permissions={permissions}
          entityPermissions={{
            view: 'view-sale-returns',
            create: 'create-sale-returns',
            edit: 'edit-sale-returns',
            delete: 'delete-sale-returns'
          }}
        />

        <Pagination
          from={saleReturns?.from || 0}
          to={saleReturns?.to || 0}
          total={saleReturns?.total || 0}
          links={saleReturns?.links || []}
          entityName={t("sale returns")}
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
            { 
              name: 'branch_id', 
              label: t('Branch'), 
              type: 'select', 
              required: true, 
              options: branches?.map((branch: any) => ({ value: branch.id, label: branch.name })) || []
            },
            { 
              name: 'sale_id', 
              label: t('Sale'), 
              type: 'custom',
              required: true,
              render: (field: any, formData: any, handleChange: any) => {
                const filteredSales = formData.branch_id 
                  ? sales?.filter((sale: any) => sale.branch_id == formData.branch_id) || []
                  : [];
                
                return (
                  <Select
                    value={formData.sale_id?.toString() || ''}
                    onValueChange={(value) => handleChange('sale_id', value)}
                    disabled={!formData.branch_id}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={formData.branch_id ? t('Select Sale') : t('Select Branch First')} />
                    </SelectTrigger>
                    <SelectContent className="z-[70000]">
                      {filteredSales.map((sale: any) => (
                        <SelectItem key={sale.id} value={sale.id.toString()}>
                          {sale.sale_number} - {sale.customer?.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                );
              }
            },
            { name: 'return_date', label: t('Return Date'), type: 'date', required: true },
            { name: 'reason', label: t('Reason'), type: 'text' },
            { 
              name: 'items', 
              label: t('Return Items'), 
              type: 'custom',
              render: (field: any, formData: any, handleChange: any, mode: string) => {
                const selectedSale = sales?.find((s: any) => s.id == formData.sale_id);
                const items = formData.items || [];
                
                if (!selectedSale) {
                  return <div className="text-gray-500 text-sm">{t('Select a sale first to add items')}</div>;
                }
                
                const addItem = (saleItem: any) => {
                  const existingIndex = items.findIndex((item: any) => item.sale_item_id === saleItem.id);
                  if (existingIndex >= 0) return;
                  
                  const newItem = {
                    product_id: saleItem.product_id,
                    sale_item_id: saleItem.id,
                    product_name: saleItem.product?.name || 'Unknown Product',
                    quantity: 1,
                    max_quantity: saleItem.quantity,
                    unit_price: saleItem.unit_price,
                    tax_rate: saleItem.tax_rate || 0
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
                    {selectedSale.items && selectedSale.items.length > 0 && mode !== 'view' && (
                      <div>
                        <h4 className="font-medium mb-2">{t('Available Items')}</h4>
                        <div className="space-y-2 max-h-32 overflow-y-auto">
                          {selectedSale.items.map((saleItem: any) => (
                            <div key={saleItem.id} className="flex items-center justify-between p-2 border rounded text-sm">
                              <div>
                                <span className="font-medium">{saleItem.product?.name || 'Unknown'}</span>
                                <span className="text-gray-500 ml-2">Qty: {saleItem.quantity}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => addItem(saleItem)}
                                disabled={items.some((item: any) => item.sale_item_id === saleItem.id)}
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
        initialData={currentItem}
        title={formMode === 'create' ? t('Add New Sale Return') : formMode === 'edit' ? t('Edit Sale Return') : t('View Sale Return')}
        mode={formMode}
      />

      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentItem?.return_number || ''}
        entityName="sale return"
      />
    </PageTemplate>
  );
}