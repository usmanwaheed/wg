import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Eye, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { SearchAndFilterBar } from '@/components/ui/search-and-filter-bar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';
import { PageTemplate } from '@/components/page-template';
import { CrudDeleteModal } from '@/components/CrudDeleteModal';

interface Contact {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

interface Props {
  contacts: {
    data: Contact[];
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

export default function ContactsIndex({ contacts, filters }: Props) {
  const { t } = useTranslation();
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [searchTerm, setSearchTerm] = useState(filters.search || '');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentContact, setCurrentContact] = useState<Contact | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const applyFilters = () => {
    const params: any = { page: 1 };
    if (searchTerm) {
      params.search = searchTerm;
    }
    router.get(route('contacts.index'), params, { preserveState: true, preserveScroll: true });
  };

  const handleView = async (contact: Contact) => {
    try {
      const response = await fetch(route('contacts.show', contact.id));
      const data = await response.json();
      setSelectedContact(data);
    } catch (error) {
      toast.error('Failed to load contact details');
    }
  };

  const handleAction = (action: string, contact: Contact) => {
    switch (action) {
      case 'view':
        handleView(contact);
        break;
      case 'delete':
        setCurrentContact(contact);
        setIsDeleteModalOpen(true);
        break;
    }
  };

  const handleDeleteConfirm = () => {
    if (currentContact) {
      router.delete(route('contacts.destroy', currentContact.id), {
        onSuccess: () => {
          setIsDeleteModalOpen(false);
          toast.success('Contact message deleted successfully');
        },
        onError: () => toast.error('Failed to delete contact message')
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
    { title: t('Contact Messages') }
  ];

  const columns = [
    { 
      key: 'name', 
      label: t('Name'), 
      sortable: true,
      render: (value: string, row: Contact) => (
        <div>
          <div className="font-medium">{row.name}</div>
          <div className="text-sm text-muted-foreground">{row.email}</div>
        </div>
      )
    },
    { 
      key: 'subject', 
      label: t('Subject'), 
      sortable: true
    },
    { 
      key: 'message', 
      label: t('Message'),
      render: (value: string) => (
        <div className="max-w-xs truncate" title={value}>
          {value}
        </div>
      )
    },
    { 
      key: 'created_at', 
      label: t('Received'), 
      sortable: true,
      render: (value: string) => formatDate(value)
    }
  ];

  return (
    <PageTemplate 
      title={t('Contact Messages')} 
      url="/contacts"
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
            router.get(route('contacts.index'), { page: 1 }, { preserveState: true, preserveScroll: true });
          }}
          onApplyFilters={applyFilters}
          currentPerPage={filters.per_page?.toString() || "10"}
          onPerPageChange={(value) => {
            const params: any = { page: 1, per_page: parseInt(value) };
            if (searchTerm) {
              params.search = searchTerm;
            }
            router.get(route('contacts.index'), params, { preserveState: true, preserveScroll: true });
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
              {contacts?.data?.map((contact: Contact) => (
                <tr key={contact.id} className="border-b hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800">
                  {columns.map((column) => (
                    <td key={`${contact.id}-${column.key}`} className="px-4 py-3">
                      {column.render ? column.render(contact[column.key as keyof Contact], contact) : contact[column.key as keyof Contact]}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleAction('view', contact)}
                            className="text-blue-500 hover:text-blue-700"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{t('View')}</TooltipContent>
                      </Tooltip>
                      
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => handleAction('delete', contact)}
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
              
              {(!contacts?.data || contacts.data.length === 0) && (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    {t('No contact messages found')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination section */}
        <Pagination
          from={contacts?.from || 0}
          to={contacts?.to || 0}
          total={contacts?.total || 0}
          links={contacts?.links}
          entityName={t('messages')}
          onPageChange={(url) => router.get(url)}
        />
      </div>

      <Dialog open={!!selectedContact} onOpenChange={() => setSelectedContact(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader className="pb-4 border-b">
            <DialogTitle className="text-xl font-semibold">{t('Contact Message Details')}</DialogTitle>
          </DialogHeader>
          {selectedContact && (
            <div className="space-y-6 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{t('Name')}</label>
                  <p className="text-gray-900 font-medium bg-gray-50 p-3 rounded-md">{selectedContact.name}</p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{t('Email')}</label>
                  <p className="text-gray-900 font-medium bg-gray-50 p-3 rounded-md">{selectedContact.email}</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{t('Subject')}</label>
                <p className="text-gray-900 font-medium bg-gray-50 p-3 rounded-md">{selectedContact.subject}</p>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{t('Message')}</label>
                <div className="bg-gray-50 p-4 rounded-md border border-gray-200 min-h-[120px]">
                  <p className="text-gray-900 leading-relaxed whitespace-pre-wrap">{selectedContact.message}</p>
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <div className="flex justify-between items-center">
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{t('Received')}</label>
                    <p className="text-gray-600 text-sm">{formatDate(selectedContact.created_at)}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={() => setSelectedContact(null)}
                    className="px-6"
                  >
                    {t('Close')}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Modal */}
      <CrudDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        itemName={currentContact?.name || ''}
        entityName="contact message"
      />
    </PageTemplate>
  );
}