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

export default function Vendors() {
  const { t } = useTranslation();
  const { auth, vendors, planLimits, filters: pageFilters = {} } = usePage().props as any;
  const permissions = auth?.permissions || [];

  const [activeView, setActiveView] = useState('list');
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
    router.get(route('vendors.index'), { 
      page: 1,
      search: searchTerm || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    router.get(route('vendors.index'), { 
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
      toast.loading(t('Creating vendor...'));
      router.post(route('vendors.store'), formData, {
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
            toast.error(t('Failed to create vendor') + `: ${Object.values(errors).join(', ')}`);
          }
        }
      });
    } else if (formMode === 'edit') {
      toast.loading(t('Updating vendor...'));
      router.put(route('vendors.update', currentItem.id), formData, {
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
            toast.error(t('Failed to update vendor') + `: ${Object.values(errors).join(', ')}`);
          }
        }
      });
    }
  };

  const handleDeleteConfirm = () => {
    toast.loading(t('Deleting vendor...'));
    router.delete(route('vendors.destroy', currentItem.id), {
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
          toast.error(t('Failed to delete vendor') + `: ${Object.values(errors).join(', ')}`);
        }
      }
    });
  };

  const handleToggleStatus = (vendor: any) => {
    const newStatus = vendor.status === 'active' ? 'inactive' : 'active';
    toast.loading(`${newStatus === 'active' ? t('Activating') : t('Deactivating')} vendor...`);
    router.put(route('vendors.toggle-status', vendor.id), {}, {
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
          toast.error(t('Failed to update vendor status') + `: ${Object.values(errors).join(', ')}`);
        }
      }
    });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setShowFilters(false);
    router.get(route('vendors.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const pageActions = [];
  // Add the "Add New Vendor" button if user has permission and within limits
  if (hasPermission(permissions, 'create-vendors')) {
    const canCreate = !planLimits || planLimits.can_create;
    pageActions.push({
      label: planLimits && !canCreate ? t('Vendor Limit Reached ({{current}}/{{max}})', { current: planLimits.current_vendors, max: planLimits.max_vendors }) : t('Add Vendor'),
      icon: <Plus className="h-4 w-4 mr-2" />,
      variant: canCreate ? 'default' : 'outline',
      onClick: canCreate ? () => handleAddNew() : () => toast.error(t('Vendor limit exceeded. Your plan allows maximum {{max}} vendors. Please upgrade your plan.', { max: planLimits.max_vendors })),
      disabled: !canCreate
    });
  }

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Vendor Management'), href: route('vendors.index') },
    { title: t('Vendors') }
  ];

  const columns = [
    { key: 'name', label: t('Name'), sortable: true },
    { key: 'company_name', label: t('Company'), sortable: true },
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
      label: t('Address'),
      render: (value: string, row: any) => {
        const parts = [row.billing_address, row.billing_city, row.billing_state].filter(Boolean);
        return parts.join(', ') || '-';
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
    },
    {
      key: 'created_at',
      label: t('Created At'),
      sortable: true,
      render: (value: string) => window.appSettings?.formatDateTime(value, false) || new Date(value).toLocaleDateString()
    }
  ];

  const actions = [
    { label: t('View'), icon: 'Eye', action: 'view', className: 'text-blue-500', requiredPermission: 'view-vendors' },
    { label: t('Edit'), icon: 'Edit', action: 'edit', className: 'text-amber-500', requiredPermission: 'edit-vendors' },
    { label: t('Toggle Status'), icon: (item: any) => item.status === 'active' ? 'Lock' : 'Unlock', action: 'toggle-status', className: 'text-amber-500', requiredPermission: 'manage-vendor-status' },
    { label: t('Delete'), icon: 'Trash2', action: 'delete', className: 'text-red-500', requiredPermission: 'delete-vendors' }
  ];

  return (
    <PageTemplate title={t("Vendor Management")} url="/vendors" actions={pageActions} breadcrumbs={breadcrumbs} noPadding>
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
            router.get(route('vendors.index'), { 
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

      {activeView === 'list' ? (
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden">
          <CrudTable
            columns={columns}
            actions={actions}
            data={vendors?.data || []}
            from={vendors?.from || 1}
            onAction={handleAction}
            sortField={pageFilters.sort_field}
            sortDirection={pageFilters.sort_direction}
            onSort={handleSort}
            permissions={permissions}
            entityPermissions={{
              view: 'view-vendors',
              create: 'create-vendors',
              edit: 'edit-vendors',
              delete: 'delete-vendors'
            }}
          />

          <Pagination
            from={vendors?.from || 0}
            to={vendors?.to || 0}
            total={vendors?.total || 0}
            links={vendors?.links}
            entityName={t("vendors")}
            onPageChange={(url) => router.get(url)}
          />
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {vendors?.data?.map((vendor: any) => (
              <Card key={vendor.id} className="bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{vendor.name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{vendor.company_name || '-'}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{vendor.email || vendor.phone || '-'}</p>
                      <div className="flex items-center">
                        <div className={`h-2 w-2 rounded-full mr-2 ${
                          vendor.status === 'active' ? 'bg-green-500' : 'bg-gray-400'
                        }`}></div>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {vendor.status === 'active' ? t('Active') : t('Inactive')}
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
                        {hasPermission(permissions, 'view-vendors') && (
                          <DropdownMenuItem onClick={() => handleAction('view', vendor)}>
                            <Eye className="h-4 w-4 mr-2" />
                            <span>{t('View Vendor')}</span>
                          </DropdownMenuItem>
                        )}
                        {hasPermission(permissions, 'manage-vendor-status') && (
                          <DropdownMenuItem onClick={() => handleAction('toggle-status', vendor)}>
                            {vendor.status === 'active' ? 
                              <Lock className="h-4 w-4 mr-2" /> : 
                              <Unlock className="h-4 w-4 mr-2" />
                            }
                            <span>{vendor.status === 'active' ? t('Disable Vendor') : t('Enable Vendor')}</span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {hasPermission(permissions, 'edit-vendors') && (
                          <DropdownMenuItem onClick={() => handleAction('edit', vendor)} className="text-amber-600">
                            <Edit className="h-4 w-4 mr-2" />
                            <span>{t('Edit')}</span>
                          </DropdownMenuItem>
                        )}
                        {hasPermission(permissions, 'delete-vendors') && (
                          <DropdownMenuItem onClick={() => handleAction('delete', vendor)} className="text-rose-600">
                            <Trash2 className="h-4 w-4 mr-2" />
                            <span>{t('Delete')}</span>
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  
                  <div className="flex gap-2">
                    {hasPermission(permissions, 'edit-vendors') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('edit', vendor)} className="flex-1">
                        <Edit className="h-4 w-4 mr-2" />
                        {t('Edit')}
                      </Button>
                    )}
                    {hasPermission(permissions, 'view-vendors') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('view', vendor)} className="flex-1">
                        <Eye className="h-4 w-4 mr-2" />
                        {t('View')}
                      </Button>
                    )}
                    {hasPermission(permissions, 'delete-vendors') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('delete', vendor)} className="flex-1">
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
              from={vendors?.from || 0}
              to={vendors?.to || 0}
              total={vendors?.total || 0}
              links={vendors?.links}
              entityName={t("vendors")}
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
            { name: 'name', label: t('Vendor Name'), type: 'text', required: true },
            { name: 'company_name', label: t('Company Name'), type: 'text' },
            { name: 'email', label: t('Email'), type: 'email' },
            { name: 'phone', label: t('Phone'), type: 'text' },
            { name: 'tax_number', label: t('Tax Number'), type: 'text' },
            { name: 'billing_address', label: t('Billing Address'), type: 'textarea' },
            { name: 'billing_city', label: t('Billing City'), type: 'text' },
            { name: 'billing_state', label: t('Billing State'), type: 'text' },
            { name: 'billing_postal_code', label: t('Billing Postal Code'), type: 'text' },
            { name: 'billing_country', label: t('Billing Country'), type: 'text' },
            { name: 'same_as_billing', label: t('Same as Billing'), type: 'checkbox', description: t('Use billing address for shipping') },
            { name: 'shipping_address', label: t('Shipping Address'), type: 'textarea' },
            { name: 'shipping_city', label: t('Shipping City'), type: 'text' },
            { name: 'shipping_state', label: t('Shipping State'), type: 'text' },
            { name: 'shipping_postal_code', label: t('Shipping Postal Code'), type: 'text' },
            { name: 'shipping_country', label: t('Shipping Country'), type: 'text' },
            { name: 'status', label: t('Status'), type: 'select', options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }], defaultValue: 'active' },
            { name: 'notes', label: t('Notes'), type: 'textarea' }
          ],
          modalSize: 'xl'
        }}
        initialData={currentItem}
        title={formMode === 'create' ? t('Add New Vendor') : formMode === 'edit' ? t('Edit Vendor') : t('View Vendor')}
        mode={formMode}
      />

      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentItem?.name || ''}
        entityName="vendor"
      />
    </PageTemplate>
  );
}