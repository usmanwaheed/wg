import { useState } from 'react';
import { PageTemplate } from '@/components/page-template';
import { usePage, router } from '@inertiajs/react';
import { Plus, Eye, Edit, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { hasPermission } from '@/utils/authorization';
import { CrudTable } from '@/components/CrudTable';
import { CrudDeleteModal } from '@/components/CrudDeleteModal';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';
import { Pagination } from '@/components/ui/pagination';
import { SearchAndFilterBar } from '@/components/ui/search-and-filter-bar';

export default function Notifications() {
  const { t } = useTranslation();
  const { auth, notifications, filters: pageFilters = {} } = usePage().props as any;
  const permissions = auth?.permissions || [];

  const [searchTerm, setSearchTerm] = useState(pageFilters.search || '');
  const [statusFilter, setStatusFilter] = useState(pageFilters.status || '');
  const [showFilters, setShowFilters] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);

  const hasActiveFilters = () => searchTerm !== '' || statusFilter !== '';
  const activeFilterCount = () => (searchTerm ? 1 : 0) + (statusFilter ? 1 : 0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    router.get(route('notifications.index'), { 
      page: 1,
      search: searchTerm || undefined,
      status: statusFilter || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    router.get(route('notifications.index'), { 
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
    router.get(route('notifications.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleAction = (action: string, item: any) => {
    setCurrentItem(item);
    switch (action) {
      case 'view':
        router.visit(route('notifications.show', item.id));
        break;
      case 'edit':
        router.visit(route('notifications.edit', item.id));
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
    router.visit(route('notifications.create'));
  };

  const handleToggleStatus = (notification: any) => {
    const newStatus = notification.status === 'active' ? 'inactive' : 'active';
    toast.loading(`${newStatus === 'active' ? t('Activating') : t('Deactivating')} notification...`);

    router.put(route('notifications.toggle-status', notification.id), {}, {
      onSuccess: (page) => {
        toast.dismiss();
        if (page.props.flash.success) {
          toast.success(page.props.flash.success);
        } else if (page.props.flash.error) {
          toast.error(page.props.flash.error);
        }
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

  const handleDeleteConfirm = () => {
    toast.loading(t('Deleting notification...'));

    router.delete(route('notifications.destroy', currentItem.id), {
      onSuccess: (page) => {
        setIsDeleteModalOpen(false);
        toast.dismiss();
        if (page.props.flash.success) {
          toast.success(page.props.flash.success);
        } else if (page.props.flash.error) {
          toast.error(page.props.flash.error);
        }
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

  const pageActions = [];
  if (hasPermission(permissions, 'create-notifications')) {
    pageActions.push({
      label: t('Add Notification'),
      icon: <Plus className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => handleAddNew()
    });
  }

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Notifications') }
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
        { value: 'active', label: t('Active') },
        { value: 'inactive', label: t('Inactive') }
      ]
    }
  ];

  const columns = [
    { 
      key: 'title', 
      label: t('Title'), 
      sortable: true,
      render: (value: string, row: any) => (
        <div className="flex items-center">
          <div 
            className="w-4 h-4 rounded-full mr-3" 
            style={{ backgroundColor: row.color }}
          ></div>
          <button
            onClick={() => router.visit(route('notifications.show', row.id))}
            className="text-blue-600 hover:text-primary font-medium"
          >
            {value}
          </button>
        </div>
      )
    },
    { 
      key: 'description', 
      label: t('Description'),
      render: (value: string) => (
        <div className="max-w-xs truncate" title={value}>
          {value}
        </div>
      )
    },
    { key: 'from_date', label: t('From Date'), render: (value: string) => new Date(value).toLocaleDateString() },
    { key: 'to_date', label: t('To Date'), render: (value: string) => new Date(value).toLocaleDateString() },
    {
      key: 'status',
      label: t('Status'),
      render: (value: string) => (
        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${
          value === 'active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        }`}>
          {t(value)}
        </span>
      )
    }
  ];

  const actions = [
    { label: t('View'), icon: 'Eye', action: 'view', className: 'text-blue-500', requiredPermission: 'view-notifications' },
    { label: t('Edit'), icon: 'Edit', action: 'edit', className: 'text-amber-500', requiredPermission: 'edit-notifications' },
    { 
      label: t('Toggle Status'), 
      icon: (item: any) => item.status === 'active' ? 'Lock' : 'Unlock',
      action: 'toggle-status', 
      className: 'text-amber-500', 
      requiredPermission: 'manage-notification-status' 
    },
    { label: t('Delete'), icon: 'Trash2', action: 'delete', className: 'text-red-500', requiredPermission: 'delete-notifications' }
  ];

  return (
    <PageTemplate title={t("Notifications")} url="/notifications" actions={pageActions} breadcrumbs={breadcrumbs} noPadding>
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
            router.get(route('notifications.index'), { 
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
          data={notifications?.data || []}
          from={notifications?.from || 1}
          onAction={handleAction}
          sortField={pageFilters.sort_field}
          sortDirection={pageFilters.sort_direction}
          onSort={handleSort}
          permissions={permissions}
          entityPermissions={{
            view: 'view-notifications',
            create: 'create-notifications',
            edit: 'edit-notifications',
            delete: 'delete-notifications'
          }}
        />

        <Pagination
          from={notifications?.from || 0}
          to={notifications?.to || 0}
          total={notifications?.total || 0}
          links={notifications?.links || []}
          entityName={t("notifications")}
          onPageChange={(url) => router.get(url)}
        />
      </div>

      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentItem?.title || ''}
        entityName="notification"
      />
    </PageTemplate>
  );
}