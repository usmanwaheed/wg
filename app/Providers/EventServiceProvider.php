<?php

namespace App\Providers;

use App\Events\BranchCreated;
use App\Events\CustomerCreated;
use App\Events\ExpenseCreated;
use App\Events\PurchaseCreated;
use App\Events\PurchaseReturnCreated;
use App\Events\QuotationCreated;
use App\Events\SaleReturnCreated;
use App\Events\UserCreated;
use App\Events\VendorCreated;
use App\Listeners\SendBranchCreatedEmail;
use App\Listeners\SendCustomerCreatedEmail;
use App\Listeners\SendExpenseCreatedEmail;
use App\Listeners\SendPurchaseCreatedEmail;
use App\Listeners\SendPurchaseReturnCreatedEmail;
use App\Listeners\SendQuotationCreatedEmail;
use App\Listeners\SendSaleReturnCreatedEmail;
use App\Listeners\SendUserCreatedEmail;
use App\Listeners\SendVendorCreatedEmail;
use App\Models\Customer;
use App\Models\Vendor;
use App\Models\Quotation;
use App\Models\Purchase;
use App\Models\Sale;
use App\Services\NotificationTemplateService;
use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;

class EventServiceProvider extends ServiceProvider
{
    /**
     * The event to listener mappings for the application.
     *
     * @var array<class-string, array<int, class-string>>
     */
    protected $listen = [
        UserCreated::class => [
            SendUserCreatedEmail::class,
            \App\Listeners\SeedNotificationTemplatesForNewCompany::class,
        ],
        VendorCreated::class => [
            SendVendorCreatedEmail::class,
        ],
        CustomerCreated::class => [
            SendCustomerCreatedEmail::class,
        ],
        BranchCreated::class => [
            SendBranchCreatedEmail::class,
        ],
        PurchaseCreated::class => [
            SendPurchaseCreatedEmail::class,
        ],
        PurchaseReturnCreated::class => [
            SendPurchaseReturnCreatedEmail::class,
        ],
        QuotationCreated::class => [
            SendQuotationCreatedEmail::class,
        ],
        SaleReturnCreated::class => [
            SendSaleReturnCreatedEmail::class,
        ],
        ExpenseCreated::class => [
            SendExpenseCreatedEmail::class,
        ],
    ];

    /**
     * Register any events for your application.
     */
    public function boot(): void
    {
        // SMS Notifications with error handling
        Customer::created(function($customer) {
            try {
                \App\Services\NotificationTemplateService::sendSMS('new_customer', $customer);
            } catch (\Exception $e) {
                \Log::error('SMS notification failed for customer: ' . $e->getMessage());
            }
        });

        Vendor::created(function($vendor) {
            try {
                \App\Services\NotificationTemplateService::sendSMS('new_vendor', $vendor);
            } catch (\Exception $e) {
                \Log::error('SMS notification failed for vendor: ' . $e->getMessage());
            }
        });

        Quotation::created(function($quotation) {
            try {
                \App\Services\NotificationTemplateService::sendSMS('new_quotation', $quotation->load('customer'));
            } catch (\Exception $e) {
                \Log::error('SMS notification failed for quotation: ' . $e->getMessage());
            }
        });

        Purchase::created(function($purchase) {
            try {
                \App\Services\NotificationTemplateService::sendSMS('new_purchase', $purchase->load('vendor'));
            } catch (\Exception $e) {
                \Log::error('SMS notification failed for purchase: ' . $e->getMessage());
            }
        });

        Sale::created(function($sale) {
            try {
                \App\Services\NotificationTemplateService::sendSMS('new_sales', $sale->load('customer'));
            } catch (\Exception $e) {
                \Log::error('SMS notification failed for sale: ' . $e->getMessage());
            }
        });

        // Webhook integrations
        \App\Models\Quotation::created(function($quotation) {
            try {
                $webhookService = app(\App\Services\WebhookService::class);
                $webhookService->triggerWebhooks('New Quote', $quotation->toArray(), $quotation->created_by);
            } catch (\Exception $e) {
                \Log::error('Quotation webhook failed: ' . $e->getMessage());
            }
        });
    }

    /**
     * Determine if events and listeners should be automatically discovered.
     */
    public function shouldDiscoverEvents(): bool
    {
        return false;
    }
}