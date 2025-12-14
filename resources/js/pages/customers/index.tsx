// pages/customers/index.tsx
import { useState } from 'react';
import { PageTemplate } from '@/components/page-template';
import { usePage, router } from '@inertiajs/react';
import { Plus, Eye, Edit, Trash2, MoreHorizontal, Lock, Unlock } from 'lucide-react';
import { hasPermission } from '@/utils/authorization';
import { CrudTable } from '@/components/CrudTable';
import { CrudFormModal } from '@/components/CrudFormModal';
import { CrudDeleteModal } from '@/components/CrudDeleteModal';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';
import { Pagination } from '@/components/ui/pagination';
import { SearchAndFilterBar } from '@/components/ui/search-and-filter-bar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export default function Customers() {
  const { t } = useTranslation();
  const { auth, customers, planLimits, filters: pageFilters = {} } = usePage().props as any;
  const permissions = auth?.permissions || [];

  // State
  const [activeView, setActiveView] = useState('list');
  const [searchTerm, setSearchTerm] = useState(pageFilters.search || '');
  const [showFilters, setShowFilters] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'view'>('create');

  // Check if any filters are active
  const hasActiveFilters = () => {
    return searchTerm !== '';
  };

  // Count active filters
  const activeFilterCount = () => {
    return (searchTerm ? 1 : 0);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    router.get(route('customers.index'), { 
      page: 1,
      search: searchTerm || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    
    router.get(route('customers.index'), { 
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
      toast.loading(t('Creating customer...'));

      router.post(route('customers.store'), formData, {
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
            toast.error(t('Failed to create customer') + `: ${Object.values(errors).join(', ')}`);
          }
        }
      });
    } else if (formMode === 'edit') {
      toast.loading(t('Updating customer...'));

      router.put(route('customers.update', currentItem.id), formData, {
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
            toast.error(t('Failed to update customer') + `: ${Object.values(errors).join(', ')}`);
          }
        }
      });
    }
  };

  const handleDeleteConfirm = () => {
    toast.loading(t('Deleting customer...'));

    router.delete(route('customers.destroy', currentItem.id), {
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
          toast.error(t('Failed to delete customer') + `: ${Object.values(errors).join(', ')}`);
        }
      }
    });
  };

  const handleToggleStatus = (customer: any) => {
    const newStatus = customer.status === 'active' ? 'inactive' : 'active';
    toast.loading(`${newStatus === 'active' ? t('Activating') : t('Deactivating')} customer...`);

    router.put(route('customers.toggle-status', customer.id), {}, {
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
          toast.error(t('Failed to update customer status') + `: ${Object.values(errors).join(', ')}`);
        }
      }
    });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setShowFilters(false);
    
    router.get(route('customers.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  // Define page actions
  const pageActions = [];

  // Add the "Add New Customer" button if user has permission and within limits
  if (hasPermission(permissions, 'create-customers')) {
    const canCreate = !planLimits || planLimits.can_create;
    pageActions.push({
      label: planLimits && !canCreate ? t('Customer Limit Reached ({{current}}/{{max}})', { current: planLimits.current_customers, max: planLimits.max_customers }) : t('Add Customer'),
      icon: <Plus className="h-4 w-4 mr-2" />,
      variant: canCreate ? 'default' : 'outline',
      onClick: canCreate ? () => handleAddNew() : () => toast.error(t('Customer limit exceeded. Your plan allows maximum {{max}} customers. Please upgrade your plan.', { max: planLimits.max_customers })),
      disabled: !canCreate
    });
  }

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Customer Management'), href: route('customers.index') },
    { title: t('Customers') }
  ];

  // Define table columns
  const columns = [
    {
      key: 'name',
      label: t('Name'),
      sortable: true
    },
    {
      key: 'contact',
      label: t('Contact'),
      render: (value: string, row: any) => {
        const contact = [];
        if (row.email) contact.push(row.email);
        if (row.phone) contact.push(row.phone);

        return contact.join(' | ') || '-';
      }
    },
    {
      key: 'billing_address',
      label: t('Billing Address'),
      render: (value: string, row: any) => {
        const parts = [row.billing_address, row.billing_city, row.billing_state].filter(Boolean);
        return parts.join(', ') || '-';
      }
    },
    {
      key: 'status',
      label: t('Status'),
      render: (value: string) => {
        return (
          <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${value === 'active'
            ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20'
            : 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20'
            }`}>
            {value === 'active' ? t('Active') : t('Inactive')}
          </span>
        );
      }
    },
    {
      key: 'created_at',
      label: t('Created At'),
      sortable: true,
      render: (value: string) => window.appSettings?.formatDateTime(value, false) || new Date(value).toLocaleDateString()
    }
  ];

  // Define table actions
  const actions = [
    {
      label: t('View'),
      icon: 'Eye',
      action: 'view',
      className: 'text-blue-500',
      requiredPermission: 'view-customers'
    },
    {
      label: t('Edit'),
      icon: 'Edit',
      action: 'edit',
      className: 'text-amber-500',
      requiredPermission: 'edit-customers'
    },
    {
      label: t('Toggle Status'),
      icon: (item: any) => item.status === 'active' ? 'Lock' : 'Unlock',
      action: 'toggle-status',
      className: 'text-amber-500',
      requiredPermission: 'manage-customer-status'
    },
    {
      label: t('Delete'),
      icon: 'Trash2',
      action: 'delete',
      className: 'text-red-500',
      requiredPermission: 'delete-customers'
    }
  ];

  return (
    <PageTemplate
      title={t("Customer Management")}
      url="/customers"
      actions={pageActions}
      breadcrumbs={breadcrumbs}
      noPadding
    >
      {/* Search and filters section */}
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
            router.get(route('customers.index'), { 
              page: 1, 
              per_page: parseInt(value),
              search: searchTerm || undefined
            }, { preserveState: true, preserveScroll: true });
          }}
          showViewToggle={true}
          activeView={activeView}
          onViewChange={setActiveView}
        />
      </div>

      {/* Content section */}
      {activeView === 'list' ? (
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden">
          <CrudTable
            columns={columns}
            actions={actions}
            data={customers?.data || []}
            from={customers?.from || 1}
            onAction={handleAction}
            sortField={pageFilters.sort_field}
            sortDirection={pageFilters.sort_direction}
            onSort={handleSort}
            permissions={permissions}
            entityPermissions={{
              view: 'view-customers',
              create: 'create-customers',
              edit: 'edit-customers',
              delete: 'delete-customers'
            }}
          />

          <Pagination
            from={customers?.from || 0}
            to={customers?.to || 0}
            total={customers?.total || 0}
            links={customers?.links}
            entityName={t("customers")}
            onPageChange={(url) => router.get(url)}
          />
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {customers?.data?.map((customer: any) => (
              <Card key={customer.id} className="bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{customer.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{customer.email || '-'}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{customer.phone || '-'}</p>
                      <div className="flex items-center">
                        <div className={`h-2 w-2 rounded-full mr-2 ${
                          customer.status === 'active' ? 'bg-green-500' : 'bg-gray-400'
                        }`}></div>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {customer.status === 'active' ? t('Active') : t('Inactive')}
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
                        {hasPermission(permissions, 'view-customers') && (
                          <DropdownMenuItem onClick={() => handleAction('view', customer)}>
                            <Eye className="h-4 w-4 mr-2" />
                            <span>{t('View Customer')}</span>
                          </DropdownMenuItem>
                        )}
                        {hasPermission(permissions, 'manage-customer-status') && (
                          <DropdownMenuItem onClick={() => handleAction('toggle-status', customer)}>
                            {customer.status === 'active' ? 
                              <Lock className="h-4 w-4 mr-2" /> : 
                              <Unlock className="h-4 w-4 mr-2" />
                            }
                            <span>{customer.status === 'active' ? t('Disable Customer') : t('Enable Customer')}</span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {hasPermission(permissions, 'edit-customers') && (
                          <DropdownMenuItem onClick={() => handleAction('edit', customer)} className="text-amber-600">
                            <Edit className="h-4 w-4 mr-2" />
                            <span>{t('Edit')}</span>
                          </DropdownMenuItem>
                        )}
                        {hasPermission(permissions, 'delete-customers') && (
                          <DropdownMenuItem onClick={() => handleAction('delete', customer)} className="text-rose-600">
                            <Trash2 className="h-4 w-4 mr-2" />
                            <span>{t('Delete')}</span>
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  
                  <div className="flex gap-2">
                    {hasPermission(permissions, 'edit-customers') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('edit', customer)} className="flex-1">
                        <Edit className="h-4 w-4 mr-2" />
                        {t('Edit')}
                      </Button>
                    )}
                    {hasPermission(permissions, 'view-customers') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('view', customer)} className="flex-1">
                        <Eye className="h-4 w-4 mr-2" />
                        {t('View')}
                      </Button>
                    )}
                    {hasPermission(permissions, 'delete-customers') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('delete', customer)} className="flex-1">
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
              from={customers?.from || 0}
              to={customers?.to || 0}
              total={customers?.total || 0}
              links={customers?.links}
              entityName={t("customers")}
              onPageChange={(url) => router.get(url)}
            />
          </div>
        </div>
      )}

      {/* Form Modal */}
      <CrudFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleFormSubmit}
        formConfig={{
          fields: [
            { name: 'name', label: t('Customer Name'), type: 'text', required: true },
            { name: 'email', label: t('Email'), type: 'email' },
            { name: 'phone', label: t('Phone'), type: 'text' },
            { name: 'date_of_birth', label: t('Date of Birth'), type: 'date' },
            { 
              name: 'gender', 
              label: t('Gender'), 
              type: 'select',
              options: [
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
                { value: 'other', label: 'Other' }
              ]
            },
            { name: 'billing_address', label: t('Billing Address'), type: 'textarea' },
            { name: 'billing_city', label: t('Billing City'), type: 'text' },
            { name: 'billing_state', label: t('Billing State'), type: 'text' },
            { name: 'billing_postal_code', label: t('Billing Postal Code'), type: 'text' },
            { name: 'billing_country', label: t('Billing Country'), type: 'text' },
            { 
              name: 'same_as_billing', 
              label: t('Same as Billing'), 
              type: 'checkbox',
              description: t('Use billing address for shipping')
            },
            { name: 'shipping_address', label: t('Shipping Address'), type: 'textarea' },
            { name: 'shipping_city', label: t('Shipping City'), type: 'text' },
            { name: 'shipping_state', label: t('Shipping State'), type: 'text' },
            { name: 'shipping_postal_code', label: t('Shipping Postal Code'), type: 'text' },
            { name: 'shipping_country', label: t('Shipping Country'), type: 'text' },
            {
              name: 'status',
              label: t('Status'),
              type: 'select',
              options: [
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' }
              ],
              defaultValue: 'active'
            },
            { name: 'notes', label: t('Notes'), type: 'textarea' }
          ],
          modalSize: 'xl'
        }}
        initialData={currentItem}
        title={
          formMode === 'create'
            ? t('Add New Customer')
            : formMode === 'edit'
              ? t('Edit Customer')
              : t('View Customer')
        }
        mode={formMode}
      />

      {/* Delete Modal */}
      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentItem?.name || ''}
        entityName="customer"
      />
    </PageTemplate>
  );
}