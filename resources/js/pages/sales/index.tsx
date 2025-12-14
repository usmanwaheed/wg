import { useState } from 'react';
import { PageTemplate } from '@/components/page-template';
import { usePage, router } from '@inertiajs/react';
import { Eye, Edit, Trash2, MoreHorizontal, Printer, Download } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import ReceiptModal from '@/components/receipt-modal';


export default function Sales() {
  const { t } = useTranslation();
  const { auth, sales, filters: pageFilters = {} } = usePage().props as any;
  const permissions = auth?.permissions || [];

  const [activeView, setActiveView] = useState('list');
  const [searchTerm, setSearchTerm] = useState(pageFilters.search || '');
  const [showFilters, setShowFilters] = useState(false);
  const [currentItem, setCurrentItem] = useState<any>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<any>(null);

  const hasActiveFilters = () => searchTerm !== '';
  const activeFilterCount = () => (searchTerm ? 1 : 0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    router.get(route('sales.index'), { 
      page: 1,
      search: searchTerm || undefined,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const handleSort = (field: string) => {
    const direction = pageFilters.sort_field === field && pageFilters.sort_direction === 'asc' ? 'desc' : 'asc';
    router.get(route('sales.index'), { 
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
      case 'print':
        setSelectedSale(item);
        setShowReceiptModal(true);
        break;
    }
  };





  const handleResetFilters = () => {
    setSearchTerm('');
    setShowFilters(false);
    router.get(route('sales.index'), {
      page: 1,
      per_page: pageFilters.per_page
    }, { preserveState: true, preserveScroll: true });
  };

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Sales Management'), href: route('sales.index') },
    { title: t('Sales') }
  ];

  const columns = [
    { 
      key: 'sale_number', 
      label: t('Sale Number'), 
      sortable: true,
      render: (value: string, row: any) => (
        <button
          onClick={() => handleAction('print', row)}
          className="text-blue-600 hover:text-primary font-medium"
        >
          {value}
        </button>
      )
    },
    { key: 'customer', label: t('Customer'), render: (value: any) => value?.name || '-' },
    { key: 'total_amount', label: t('Total'), sortable: true, render: (value: number) => window.appSettings.formatCurrency(value) },
    { key: 'payment_method', label: t('Payment Method'), render: (value: string) => value?.replace('_', ' ').toUpperCase() },
    {
      key: 'status',
      label: t('Status'),
      render: (value: string) => {
        const statusColors = {
          completed: 'bg-green-50 text-green-700 ring-green-600/20',
          cancelled: 'bg-red-50 text-red-700 ring-red-600/20',
          refunded: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20'
        };
        return (
          <Badge className={`${statusColors[value as keyof typeof statusColors]} ring-1 ring-inset`}>
            {value?.charAt(0).toUpperCase() + value?.slice(1)}
          </Badge>
        );
      }
    },
    { key: 'sale_date', label: t('Date'), sortable: true, render: (value: string) => window.appSettings?.formatDateTime(value, false) || new Date(value).toLocaleDateString() }
  ];

  const actions = [
    { label: t('Print Receipt'), icon: 'Printer', action: 'print', className: 'text-green-500', requiredPermission: 'view-sales' }
  ];

  return (
    <PageTemplate title={t("Sales Management")} url="/sales" breadcrumbs={breadcrumbs} noPadding>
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
            router.get(route('sales.index'), { 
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
            data={sales?.data || []}
            from={sales?.from || 1}
            onAction={handleAction}
            sortField={pageFilters.sort_field}
            sortDirection={pageFilters.sort_direction}
            onSort={handleSort}
            permissions={permissions}
            entityPermissions={{
              view: 'view-sales',
              edit: 'edit-sales',
              delete: 'delete-sales'
            }}
          />

          <Pagination
            from={sales?.from || 0}
            to={sales?.to || 0}
            total={sales?.total || 0}
            links={sales?.links}
            entityName={t("sales")}
            onPageChange={(url) => router.get(url)}
          />
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sales?.data?.map((sale: any) => (
              <Card key={sale.id} className="bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{sale.sale_number}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{sale.customer?.name || 'Walk-in Customer'}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{window.appSettings.formatCurrency(sale.total_amount)}</p>
                      <div className="flex items-center">
                        <Badge className={`${
                          sale.status === 'completed' ? 'bg-green-50 text-green-700' :
                          sale.status === 'cancelled' ? 'bg-red-50 text-red-700' :
                          'bg-yellow-50 text-yellow-700'
                        }`}>
                          {sale.status?.charAt(0).toUpperCase() + sale.status?.slice(1)}
                        </Badge>
                      </div>
                    </div>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48 z-50" sideOffset={5}>
                        {hasPermission(permissions, 'view-sales') && (
                          <DropdownMenuItem onClick={() => handleAction('print', sale)}>
                            <Printer className="h-4 w-4 mr-2" />
                            <span>{t('Print Receipt')}</span>
                          </DropdownMenuItem>
                        )}

                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  
                  <div className="flex gap-2">
                    {hasPermission(permissions, 'view-sales') && (
                      <Button variant="outline" size="sm" onClick={() => handleAction('print', sale)} className="flex-1">
                        <Printer className="h-4 w-4 mr-2" />
                        {t('Print Receipt')}
                      </Button>
                    )}

                  </div>
                </div>
              </Card>
            ))}
          </div>
          
          <div className="mt-6 bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden">
            <Pagination
              from={sales?.from || 0}
              to={sales?.to || 0}
              total={sales?.total || 0}
              links={sales?.links}
              entityName={t("sales")}
              onPageChange={(url) => router.get(url)}
            />
          </div>
        </div>
      )}



      {/* Receipt Modal */}
      {selectedSale && (
        <ReceiptModal
          isOpen={showReceiptModal}
          onClose={() => {
            setShowReceiptModal(false);
            setSelectedSale(null);
          }}
          sale={selectedSale}
          companyInfo={{
            name: window.appSettings?.get('companyName') || 'Your Company Name',
            address: window.appSettings?.get('companyAddress') || '',
            phone: window.appSettings?.get('companyTelephone') || '',
            email: auth?.user?.email || ''
          }}
        />
      )}
    </PageTemplate>
  );
}