import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { SearchAndFilterBar } from '@/components/ui/search-and-filter-bar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';
import { PageTemplate } from '@/components/page-template';
import { CrudDeleteModal } from '@/components/CrudDeleteModal';

interface Subscriber {
  id: number;
  email: string;
  created_at: string;
}

interface Props {
  subscribers: {
    data: Subscriber[];
    links: any[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
  };
  filters: {
    search?: string;
    per_page?: number;
    sort_field?: string;
    sort_direction?: string;
  };
}

export default function NewsletterSubscribersIndex({ subscribers, filters }: Props) {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState(filters.search || '');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentSubscriber, setCurrentSubscriber] = useState<Subscriber | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    const params: any = { page: 1 };
    if (searchTerm) {
      params.search = searchTerm;
    }
    router.get(route('newsletter-subscribers.index'), params, { preserveState: true, preserveScroll: true });
  };

  const handleDelete = (subscriber: Subscriber) => {
    setCurrentSubscriber(subscriber);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (currentSubscriber) {
      router.delete(route('newsletter-subscribers.destroy', currentSubscriber.id), {
        onSuccess: () => {
          setIsDeleteModalOpen(false);
          toast.success('Newsletter subscriber deleted successfully');
        },
        onError: () => toast.error('Failed to delete newsletter subscriber')
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Newsletter Subscribers') }
  ];

  const columns = [
    { 
      key: 'email', 
      label: t('Email'), 
      sortable: true
    },
    { 
      key: 'created_at', 
      label: t('Subscribed At'), 
      sortable: true,
      render: (value: string) => formatDate(value)
    }
  ];

  return (
    <PageTemplate 
      title={t('Newsletter Subscribers')} 
      url="/newsletter-subscribers"
      breadcrumbs={breadcrumbs}
      noPadding
    >
      {/* Search section */}
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow mb-4 p-4">
        <SearchAndFilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          onSearch={handleSearch}
          filters={[]}
          showFilters={false}
          setShowFilters={() => {}}
          hasActiveFilters={() => false}
          activeFilterCount={() => 0}
          onResetFilters={() => {
            setSearchTerm('');
            router.get(route('newsletter-subscribers.index'), { page: 1 }, { preserveState: true, preserveScroll: true });
          }}
          onApplyFilters={applyFilters}
          currentPerPage={filters.per_page?.toString() || "10"}
          onPerPageChange={(value) => {
            const params: any = { page: 1, per_page: parseInt(value) };
            if (searchTerm) {
              params.search = searchTerm;
            }
            router.get(route('newsletter-subscribers.index'), params, { preserveState: true, preserveScroll: true });
          }}
        />
      </div>

      {/* Table section */}
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 dark:bg-gray-800 dark:border-gray-700">
                {columns.map((column) => (
                  <th 
                    key={column.key} 
                    className="px-4 py-3 text-left font-medium text-gray-500 cursor-pointer"
                  >
                    <div className="flex items-center">
                      {column.label}
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3 text-right font-medium text-gray-500">
                  {t('Actions')}
                </th>
              </tr>
            </thead>
            <tbody>
              {subscribers?.data?.map((subscriber: Subscriber) => (
                <tr key={subscriber.id} className="border-b hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800">
                  {columns.map((column) => (
                    <td key={`${subscriber.id}-${column.key}`} className="px-4 py-3">
                      {column.render ? column.render(subscriber[column.key as keyof Subscriber]) : subscriber[column.key as keyof Subscriber]}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => handleDelete(subscriber)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{t('Delete')}</TooltipContent>
                      </Tooltip>
                    </div>
                  </td>
                </tr>
              ))}
              
              {(!subscribers?.data || subscribers.data.length === 0) && (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    {t('No newsletter subscribers found')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination section */}
        <Pagination
          from={subscribers?.from || 0}
          to={subscribers?.to || 0}
          total={subscribers?.total || 0}
          links={subscribers?.links}
          entityName={t('subscribers')}
          onPageChange={(url) => router.get(url)}
        />
      </div>

      {/* Delete Modal */}
      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentSubscriber?.email || ''}
        entityName="newsletter subscriber"
      />
    </PageTemplate>
  );
}