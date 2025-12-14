import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface Faq {
  id: number;
  question: string;
  answer: string;
}

interface FaqSectionProps {
  brandColor?: string;
  faqs: Faq[];
  settings?: any;
  sectionData?: {
    title?: string;
    subtitle?: string;
    cta_text?: string;
    button_text?: string;
    default_faqs?: Array<{
      question: string;
      answer: string;
    }>;
  };
}

export default function FaqSection({ faqs, settings, sectionData, brandColor = '#3b82f6' }: FaqSectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const { t } = useTranslation();

  // Default FAQs if none provided
  const defaultFaqs = [
    {
      id: 1,
      question: t('How does the POS system work?'),
      answer: t('Our POS system allows you to process sales, manage inventory, track customer data, and generate reports all in one platform. Simply set up your products, start processing transactions, and manage your business efficiently.')
    },
    {
      id: 2,
      question: t('Is my business data secure?'),
      answer: t('Yes, we use enterprise-grade security measures to protect your business data. All transactions and customer information are encrypted and stored securely with regular backups.')
    },
    {
      id: 3,
      question: t('Can I manage inventory with this POS system?'),
      answer: t('Absolutely! Our POS system includes comprehensive inventory management features including stock tracking, low stock alerts, product categorization, and automated reordering.')
    },
    {
      id: 4,
      question: t('Do I need technical skills to use the POS system?'),
      answer: t('Not at all! Our POS system is designed to be user-friendly with an intuitive interface. You can start processing sales and managing your business within minutes of setup.')
    },
    {
      id: 5,
      question: t('Can I track sales and generate reports?'),
      answer: t('Yes, our analytics dashboard provides detailed sales reports, revenue tracking, customer insights, and business performance metrics to help you make informed decisions.')
    },
    {
      id: 6,
      question: t('What payment methods are supported?'),
      answer: t('Our POS system supports multiple payment methods including cash, credit/debit cards, mobile payments, and digital wallets to provide flexibility for your customers.')
    }
  ];

  const backendFaqs = sectionData?.default_faqs?.map((faq, index) => ({
    id: index + 1,
    ...faq
  })) || defaultFaqs;
  
  const displayFaqs = faqs.length > 0 ? faqs : backendFaqs;

  const toggleFaq = (id: number) => {
    setOpenFaq(openFaq === id ? null : id);
  };

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12 lg:mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            {sectionData?.title || t('Frequently Asked Questions')}
          </h2>
          <p className="text-lg text-gray-600 leading-relaxed font-medium">
            {sectionData?.subtitle || t('Got questions? We\'ve got answers. If you can\'t find what you\'re looking for, feel free to contact our support team.')}
          </p>
        </div>

        <div className="space-y-2 sm:space-y-3">
          {displayFaqs.map((faq) => (
            <div
              key={faq.id}
              className="bg-gray-50 border border-gray-200 rounded-lg"
            >
              <button
                onClick={() => toggleFaq(faq.id)}
                className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-gray-100 transition-colors"
                aria-expanded={openFaq === faq.id}
                aria-controls={`faq-answer-${faq.id}`}
                aria-describedby={`faq-question-${faq.id}`}
              >
                <h3 className="text-lg font-semibold text-gray-900 pr-4" id={`faq-question-${faq.id}`}>
                  {faq.question}
                </h3>
                {openFaq === faq.id ? (
                  <ChevronUp className="w-5 h-5 text-gray-600 flex-shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-600 flex-shrink-0" aria-hidden="true" />
                )}
              </button>
              
              {openFaq === faq.id && (
                <div className="px-6 pb-4 border-t border-gray-200" id={`faq-answer-${faq.id}`} role="region" aria-labelledby={`faq-question-${faq.id}`}>
                  <p className="text-gray-600 leading-relaxed pt-4">
                    {faq.answer}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>

        {(sectionData?.cta_text || sectionData?.button_text) && (
          <div className="text-center mt-8 sm:mt-12">
            <p className="text-gray-600 mb-4">
              {sectionData?.cta_text || t('Still have questions?')}
            </p>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 text-white px-6 py-3 rounded-lg transition-colors font-semibold"
              style={{ backgroundColor: brandColor }}
            >
              {sectionData?.button_text || t('Contact Support')}
            </a>
          </div>
        )}
      </div>
    </section>
  );
}