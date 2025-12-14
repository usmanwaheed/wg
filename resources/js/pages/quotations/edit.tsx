import { usePage } from '@inertiajs/react';
import QuotationForm from './form';

export default function EditQuotation() {
  const { quotation } = usePage().props as any;
  
  return <QuotationForm mode="edit" quotation={quotation} />;
}