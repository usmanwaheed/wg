import { useState } from 'react';
import { PageTemplate } from '@/components/page-template';
import { usePage, router } from '@inertiajs/react';
import { Plus, Eye, CheckCircle, XCircle, Send, ArrowRight } from 'lucide-react';
import { hasPermission } from '@/utils/authorization';
import { CrudTable } from '@/components/CrudTable';
import { CrudFormModal } from '@/components/CrudFormModal';
import { CrudDeleteModal } from '@/components/CrudDeleteModal';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';
import { Pagination } from '@/components/ui/pagination';
import { SearchAndFilterBar } from '@/components/ui/search-and-filter-bar';

export default function Quotations() {
  const { t } = useTranslation();
  const { auth, quotations, customers, branches, products, filters: pageFilters = {} } = usePage().props as any;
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
    router.get(route('quotations.index'), { 
      page: 1,
      search: searchTerm || undefined,
      status: statusFilter || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    router.get(route('quotations.index'), { 
      sort_field: field, 
      sort_direction: direction, 
      page: 1,
      search: searchTerm || undefined,
      status: statusFilter || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setShowFilters(false);
    router.get(route('quotations.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleAction = (action: string, item: any) => {
    setCurrentItem(item);
    switch (action) {
      case 'view':
        router.visit(route('quotations.show', item.id));
        break;
      case 'edit':
        router.visit(route('quotations.edit', item.id));
        break;
      case 'delete':
        setIsDeleteModalOpen(true);
        break;
    }
  };

  const handleAddNew = () => {
    router.visit(route('quotations.create'));
  };

  const handleFormSubmit = (formData: any) => {
    if (formMode === 'create') {
      toast.loading(t('Creating quotation...'));
      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
      fetch(route('quotations.store'), {
        method: 'POST',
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
            toast.success(data.message);
            router.reload();
          } else {
            toast.error(data.message);
          }
        })
        .catch(error => {
          toast.dismiss();
          toast.error(t('Network error occurred'));
        });
    }
  };

  const handleDeleteConfirm = () => {
    toast.loading(t('Deleting quotation...'));
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    fetch(route('quotations.destroy', currentItem.id), {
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
          toast.success(data.message);
          router.reload();
        } else {
          toast.error(data.message);
        }
      })
      .catch(error => {
        toast.dismiss();
        setIsDeleteModalOpen(false);
        toast.error(t('Network error occurred'));
      });
  };

  const pageActions = [];
  if (hasPermission(permissions, 'create-quotations')) {
    pageActions.push({
      label: t('Add Quotation'),
      icon: <Plus className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleAddNew()
    });
  }

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Quotation Management'), href: route('quotations.index') },
    { title: t('Quotations') }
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
        { value: 'rejected', label: t('Rejected') },
        { value: 'sent', label: t('Sent') },
        { value: 'converted', label: t('Converted') }
      ]
    }
  ];

  const columns = [
    { 
      key: 'quotation_number', 
      label: t('Quotation Number'), 
      sortable: true,
      render: (value: string, row: any) => (
        <button
          onClick={() => router.visit(route('quotations.show', row.id))}
          className="text-blue-600 hover:text-primary font-medium"
        >
          {value}
        </button>
      )
    },
    { key: 'customer', label: t('Customer'), render: (value: any) => value?.name || '-' },
    { key: 'quotation_date', label: t('Date'), render: (value: string) => new Date(value).toLocaleDateString() },
    { key: 'total_amount', label: t('Total Amount'), render: (value: number) => window.appSettings.formatCurrency(value || 0) },
    {
      key: 'status',
      label: t('Status'),
      render: (value: string) => (
        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${
          value === 'approved' ? 'bg-green-50 text-green-700' :
          value === 'rejected' ? 'bg-red-50 text-red-700' :
          'bg-yellow-50 text-yellow-700'
        }`}>
          {t(value)}
        </span>
      )
    }
  ];

  const actions = [
    { label: t('View'), icon: 'Eye', action: 'view', className: 'text-blue-500', requiredPermission: 'view-quotations' },
    { label: t('Edit'), icon: 'Edit', action: 'edit', className: 'text-amber-500', requiredPermission: 'edit-quotations' },
    { label: t('Delete'), icon: 'Trash2', action: 'delete', className: 'text-red-500', requiredPermission: 'delete-quotations' }
  ];

  return (
    <PageTemplate title={t("Quotations")} url="/quotations" actions={pageActions} breadcrumbs={breadcrumbs} noPadding>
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
            router.get(route('quotations.index'), { 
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
          data={quotations?.data || []}
          from={quotations?.from || 1}
          onAction={handleAction}
          sortField={pageFilters.sort_field}
          sortDirection={pageFilters.sort_direction}
          onSort={handleSort}
          permissions={permissions}
          entityPermissions={{
            view: 'view-quotations',
            create: 'create-quotations',
            edit: 'edit-quotations',
            delete: 'delete-quotations'
          }}
        />

        <Pagination
          from={quotations?.from || 0}
          to={quotations?.to || 0}
          total={quotations?.total || 0}
          links={quotations?.links || []}
          entityName={t("quotations")}
          onPageChange={(url) => router.get(url)}
        />
      </div>

      <CrudFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleFormSubmit}
        formConfig={{
          fields: [
            { name: 'customer_id', label: t('Customer'), type: 'select', required: true, options: customers?.map((customer: any) => ({ value: customer.id, label: customer.name })) || [] },
            { name: 'branch_id', label: t('Branch'), type: 'select', required: true, options: branches?.map((branch: any) => ({ value: branch.id, label: branch.name })) || [] },
            { name: 'quotation_date', label: t('Quotation Date'), type: 'date', required: true },
            { name: 'valid_until', label: t('Valid Until'), type: 'date', required: true },
            { 
              name: 'items', 
              label: t('Items'), 
              type: 'custom',
              render: (field: any, formData: any, handleChange: any) => {
                const items = formData.items || [];
                
                const addItem = () => {
                  handleChange('items', [...items, { product_id: '', quantity: 1, unit_price: 0, discount_amount: 0, tax_rate: 0 }]);
                };
                
                const updateItem = (index: number, field: string, value: any) => {
                  const updatedItems = [...items];
                  updatedItems[index][field] = value;
                  handleChange('items', updatedItems);
                };
                
                const removeItem = (index: number) => {
                  handleChange('items', items.filter((_: any, i: number) => i !== index));
                };
                
                return (
                  <div className="space-y-2">
                    {items.map((item: any, index: number) => (
                      <div key={index} className="grid grid-cols-6 gap-2 p-2 border rounded">
                        <select
                          value={item.product_id}
                          onChange={(e) => updateItem(index, 'product_id', e.target.value)}
                          className="px-2 py-1 border rounded text-sm"
                        >
                          <option value="">{t('Select Product')}</option>
                          {products?.map((product: any) => (
                            <option key={product.id} value={product.id}>{product.name}</option>
                          ))}
                        </select>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                          className="px-2 py-1 border rounded text-sm"
                          placeholder={t('Qty')}
                        />
                        <input
                          type="number"
                          value={item.unit_price}
                          onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                          className="px-2 py-1 border rounded text-sm"
                          placeholder={t('Price')}
                        />
                        <input
                          type="number"
                          value={item.discount_amount}
                          onChange={(e) => updateItem(index, 'discount_amount', parseFloat(e.target.value) || 0)}
                          className="px-2 py-1 border rounded text-sm"
                          placeholder={t('Discount')}
                        />
                        <input
                          type="number"
                          value={item.tax_rate}
                          onChange={(e) => updateItem(index, 'tax_rate', parseFloat(e.target.value) || 0)}
                          className="px-2 py-1 border rounded text-sm"
                          placeholder={t('Tax %')}
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="px-2 py-1 bg-red-500 text-white rounded text-sm"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addItem}
                      className="w-full px-4 py-2 bg-blue-500 text-white rounded"
                    >
                      {t('Add Item')}
                    </button>
                  </div>
                );
              }
            },
            { name: 'notes', label: t('Notes'), type: 'textarea' }
          ],
          modalSize: 'xl'
        }}
        initialData={currentItem}
        title={formMode === 'create' ? t('Add Quotation') : formMode === 'edit' ? t('Edit Quotation') : t('View Quotation')}
        mode={formMode}
      />

      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentItem?.quotation_number || ''}
        entityName="quotation"
      />
    </PageTemplate>
  );
}