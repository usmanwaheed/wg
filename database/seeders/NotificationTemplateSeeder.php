<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\NotificationTemplate;
use App\Models\NotificationTemplateLang;
use App\Models\User;

class NotificationTemplateSeeder extends Seeder
{
    public function run(): void
    {
        // Use authenticated user if available, otherwise fallback to first company user
        $user = auth()->user();
        
        if (!$user || $user->type !== 'company') {
            $user = User::where('type', 'company')->first();
            if (!$user) {
                $user = User::first();
            }
        }

        if (!$user) {
            return;
        }

        $notifications = [
            'new_customer' => 'New Customer',
            'new_vendor' => 'New Vendor',
            'new_quotation' => 'New Quotation',
            'new_sales' => 'New Sales',
            'new_return' => 'New Return',
            'new_purchase' => 'New Purchase'
        ];

        $defaultTemplate = [
            'new_customer' => [
                'variables' => '{
                    "Customer Name":"customer_name",
                    "Customer Email": "customer_email",
                    "Customer Phone number": "customer_phone_number",
                    "Company Name": "user_name",
                    "App Name": "app_name"
                    }',
                'subject' => [
                    'en' => 'Customer Created',
                    'es' => 'Cliente Creado',
                    'ar' => 'تم إنشاء العميل',
                    'da' => 'Kunde Oprettet',
                    'de' => 'Kunde Erstellt',
                    'fr' => 'Client Créé',
                    'he' => 'לקוח נוצר',
                    'it' => 'Cliente Creato',
                    'ja' => '顧客が作成されました',
                    'nl' => 'Klant Aangemaakt',
                    'pl' => 'Klient Utworzony',
                    'pt' => 'Cliente Criado',
                    'pt-br' => 'Cliente Criado',
                    'ru' => 'Клиент Создан',
                    'tr' => 'Müşteri Oluşturuldu',
                    'zh' => '客户已创建',
                ],
                'lang' => [
                    'en' => 'New Customer {customer_name} created by {user_name}.',
                    'es' => 'Nuevo cliente {customer_name} creado por {user_name}.',
                    'ar' => 'تم إنشاء عميل جديد {customer_name} بواسطة {user_name}.',
                    'da' => 'Ny kunde {customer_name} oprettet af {user_name}.',
                    'de' => 'Neuer Kunde {customer_name} erstellt von {user_name}.',
                    'fr' => 'Nouveau client {customer_name} créé par {user_name}.',
                    'he' => 'לקוח חדש {customer_name} נוצר על ידי {user_name}.',
                    'it' => 'Nuovo cliente {customer_name} creato da {user_name}.',
                    'ja' => '新しい顧客 {customer_name} が {user_name} によって作成されました。',
                    'nl' => 'Nieuwe klant {customer_name} gemaakt door {user_name}.',
                    'pl' => 'Nowy klient {customer_name} utworzony przez {user_name}.',
                    'pt' => 'Novo cliente {customer_name} criado por {user_name}.',
                    'pt-br' => 'Novo cliente {customer_name} criado por {user_name}.',
                    'ru' => 'Новый клиент {customer_name} создан пользователем {user_name}.',
                    'tr' => 'Yeni müşteri {customer_name}, {user_name} tarafından oluşturuldu.',
                    'zh' => '新客户 {customer_name} 由 {user_name} 创建。',
                ]
            ],

            'new_vendor' => [
                'variables' => '{
                    "Vendor Name":"vendor_name",
                    "Vendor Email": "vendor_email",
                    "Vendor Phone number": "vendor_phone_number",
                    "Company Name": "user_name",
                    "App Name": "app_name"
                    }',
                'subject' => [
                    'en' => 'Vendor Created',
                    'es' => 'Proveedor Creado',
                    'ar' => 'تم إنشاء البائع',
                    'da' => 'Leverandør Oprettet',
                    'de' => 'Anbieter Erstellt',
                    'fr' => 'Fournisseur Créé',
                    'he' => 'ספק נוצר',
                    'it' => 'Fornitore Creato',
                    'ja' => 'ベンダーが作成されました',
                    'nl' => 'Leverancier Aangemaakt',
                    'pl' => 'Dostawca Utworzony',
                    'pt' => 'Fornecedor Criado',
                    'pt-br' => 'Fornecedor Criado',
                    'ru' => 'Поставщик Создан',
                    'tr' => 'Satıcı Oluşturuldu',
                    'zh' => '供应商已创建',
                ],
                'lang' => [
                    'en' => 'New Vendor {vendor_name} created by {user_name}.',
                    'es' => 'Nuevo proveedor {vendor_name} creado por {user_name}.',
                    'ar' => 'تم إنشاء بائع جديد {vendor_name} بواسطة {user_name}.',
                    'da' => 'Ny leverandør {vendor_name} oprettet af {user_name}.',
                    'de' => 'Neuer Anbieter {vendor_name} erstellt von {user_name}.',
                    'fr' => 'Nouveau fournisseur {vendor_name} créé par {user_name}.',
                    'he' => 'ספק חדש {vendor_name} נוצר על ידי {user_name}.',
                    'it' => 'Nuovo fornitore {vendor_name} creato da {user_name}.',
                    'ja' => '新しいベンダー {vendor_name} が {user_name} によって作成されました。',
                    'nl' => 'Nieuwe leverancier {vendor_name} gemaakt door {user_name}.',
                    'pl' => 'Nowy dostawca {vendor_name} utworzony przez {user_name}.',
                    'pt' => 'Novo fornecedor {vendor_name} criado por {user_name}.',
                    'pt-br' => 'Novo fornecedor {vendor_name} criado por {user_name}.',
                    'ru' => 'Новый поставщик {vendor_name} создан пользователем {user_name}.',
                    'tr' => 'Yeni satıcı {vendor_name}, {user_name} tarafından oluşturuldu.',
                    'zh' => '新供应商 {vendor_name} 由 {user_name} 创建。',
                ]
            ],

            'new_quotation' => [
                'variables' => '{
                        "Quotation Date":"quotation_date",
                        "Quotation Reference No":"quotation_reference_no",
                        "Quotation Customers": "quotation_customers",
                        "Customer Email": "customer_email",
                        "Company Name": "user_name",
                        "App Name": "app_name"
                        }',
                'subject' => [
                    'en' => 'Quotation Created',
                    'es' => 'Cotización Creada',
                    'ar' => 'تم إنشاء عرض الأسعار',
                    'da' => 'Tilbud Oprettet',
                    'de' => 'Angebot Erstellt',
                    'fr' => 'Devis Créé',
                    'he' => 'הצעת מחיר נוצרה',
                    'it' => 'Preventivo Creato',
                    'ja' => '見積もりが作成されました',
                    'nl' => 'Offerte Aangemaakt',
                    'pl' => 'Oferta Utworzona',
                    'pt' => 'Cotação Criada',
                    'pt-br' => 'Cotação Criada',
                    'ru' => 'Предложение Создано',
                    'tr' => 'Teklif Oluşturuldu',
                    'zh' => '报价已创建',
                ],
                'lang' => [
                    'en' => 'New Quotation {quotation_reference_no} created by {user_name}.',
                    'es' => 'Nueva cotización {quotation_reference_no} creada por {user_name}.',
                    'ar' => 'تم إنشاء عرض أسعار جديد {quotation_reference_no} بواسطة {user_name}.',
                    'da' => 'Nyt tilbud {quotation_reference_no} oprettet af {user_name}.',
                    'de' => 'Neues Angebot {quotation_reference_no} erstellt von {user_name}.',
                    'fr' => 'Nouveau devis {quotation_reference_no} créé par {user_name}.',
                    'he' => 'הצעת מחיר חדשה {quotation_reference_no} נוצרה על ידי {user_name}.',
                    'it' => 'Nuovo preventivo {quotation_reference_no} creato da {user_name}.',
                    'ja' => '新しい見積もり {quotation_reference_no} が {user_name} によって作成されました。',
                    'nl' => 'Nieuwe offerte {quotation_reference_no} gemaakt door {user_name}.',
                    'pl' => 'Nowa oferta {quotation_reference_no} utworzona przez {user_name}.',
                    'pt' => 'Nova cotação {quotation_reference_no} criada por {user_name}.',
                    'pt-br' => 'Nova cotação {quotation_reference_no} criada por {user_name}.',
                    'ru' => 'Новое предложение {quotation_reference_no} создано пользователем {user_name}.',
                    'tr' => 'Yeni teklif {quotation_reference_no}, {user_name} tarafından oluşturuldu.',
                    'zh' => '新报价 {quotation_reference_no} 由 {user_name} 创建。',
                ]
            ],

            'new_sales' => [
                'variables' => '{
                            "Customer Name": "customer_name",
                            "Customer Email": "customer_email",
                            "Sale Reference": "sale_reference",
                            "Company Name": "user_name",
                            "App Name": "app_name"
                            }',
                'subject' => [
                    'en' => 'Sale Created',
                    'es' => 'Venta Creada',
                    'ar' => 'تم إنشاء المبيعات',
                    'da' => 'Salg Oprettet',
                    'de' => 'Verkauf Erstellt',
                    'fr' => 'Vente Créée',
                    'he' => 'מכירה נוצרה',
                    'it' => 'Vendita Creata',
                    'ja' => '販売が作成されました',
                    'nl' => 'Verkoop Aangemaakt',
                    'pl' => 'Sprzedaż Utworzona',
                    'pt' => 'Venda Criada',
                    'pt-br' => 'Venda Criada',
                    'ru' => 'Продажа Создана',
                    'tr' => 'Satış Oluşturuldu',
                    'zh' => '销售已创建',
                ],
                'lang' => [
                    'en' => 'New Sale {sale_reference} for {customer_name} created by {user_name}.',
                    'es' => 'Nueva venta {sale_reference} para {customer_name} creada por {user_name}.',
                    'ar' => 'مبيعات جديدة {sale_reference} للعميل {customer_name} تم إنشاؤها بواسطة {user_name}.',
                    'da' => 'Nyt salg {sale_reference} for {customer_name} oprettet af {user_name}.',
                    'de' => 'Neuer Verkauf {sale_reference} für {customer_name} erstellt von {user_name}.',
                    'fr' => 'Nouvelle vente {sale_reference} pour {customer_name} créée par {user_name}.',
                    'he' => 'מכירה חדשה {sale_reference} עבור {customer_name} נוצרה על ידי {user_name}.',
                    'it' => 'Nuova vendita {sale_reference} per {customer_name} creata da {user_name}.',
                    'ja' => '{customer_name} の新しい販売 {sale_reference} が {user_name} によって作成されました。',
                    'nl' => 'Nieuwe verkoop {sale_reference} voor {customer_name} gemaakt door {user_name}.',
                    'pl' => 'Nowa sprzedaż {sale_reference} dla {customer_name} utworzona przez {user_name}.',
                    'pt' => 'Nova venda {sale_reference} para {customer_name} criada por {user_name}.',
                    'pt-br' => 'Nova venda {sale_reference} para {customer_name} criada por {user_name}.',
                    'ru' => 'Новая продажа {sale_reference} для {customer_name} создана пользователем {user_name}.',
                    'tr' => '{customer_name} için yeni satış {sale_reference}, {user_name} tarafından oluşturuldu.',
                    'zh' => '为 {customer_name} 创建的新销售 {sale_reference} 由 {user_name} 创建。',
                ]
            ],

            'new_return' => [
                'variables' => '{
                                "Customer Name": "customer_name",
                                "Vendor Name": "vendor_name",
                                "Return Note":"return_note",
                                "Staff Note": "staff_note",
                                "Company Name": "user_name",
                                "App Name": "app_name"
                                }',
                'subject' => [
                    'en' => 'Return Created',
                    'es' => 'Devolución Creada',
                    'ar' => 'تم إنشاء الإرجاع',
                    'da' => 'Retur Oprettet',
                    'de' => 'Rückgabe Erstellt',
                    'fr' => 'Retour Créé',
                    'he' => 'החזרה נוצרה',
                    'it' => 'Reso Creato',
                    'ja' => '返品が作成されました',
                    'nl' => 'Retour Aangemaakt',
                    'pl' => 'Zwrot Utworzony',
                    'pt' => 'Devolução Criada',
                    'pt-br' => 'Devolução Criada',
                    'ru' => 'Возврат Создан',
                    'tr' => 'İade Oluşturuldu',
                    'zh' => '退货已创建',
                ],
                'lang' => [
                    'en' => 'New Return for {customer_name} created by {user_name}.',
                    'es' => 'Nueva devolución para {customer_name} creada por {user_name}.',
                    'ar' => 'إرجاع جديد للعميل {customer_name} تم إنشاؤه بواسطة {user_name}.',
                    'da' => 'Ny retur for {customer_name} oprettet af {user_name}.',
                    'de' => 'Neue Rückgabe für {customer_name} erstellt von {user_name}.',
                    'fr' => 'Nouveau retour pour {customer_name} créé par {user_name}.',
                    'he' => 'החזרה חדשה עבור {customer_name} נוצרה על ידי {user_name}.',
                    'it' => 'Nuovo reso per {customer_name} creato da {user_name}.',
                    'ja' => '{customer_name} の新しい返品が {user_name} によって作成されました。',
                    'nl' => 'Nieuwe retour voor {customer_name} gemaakt door {user_name}.',
                    'pl' => 'Nowy zwrot dla {customer_name} utworzony przez {user_name}.',
                    'pt' => 'Nova devolução para {customer_name} criada por {user_name}.',
                    'pt-br' => 'Nova devolução para {customer_name} criada por {user_name}.',
                    'ru' => 'Новый возврат для {customer_name} создан пользователем {user_name}.',
                    'tr' => '{customer_name} için yeni iade, {user_name} tarafından oluşturuldu.',
                    'zh' => '为 {customer_name} 创建的新退货由 {user_name} 创建。',
                ]
            ],

            'new_purchase' => [
                'variables' => '{
                                    "Vendor Name": "vendor_name",
                                    "Vendor Email": "vendor_email",
                                    "Purchase Reference": "purchase_reference",
                                    "Company Name": "user_name",
                                    "App Name": "app_name"
                                    }',
                'subject' => [
                    'en' => 'Purchase Created',
                    'es' => 'Compra Creada',
                    'ar' => 'تم إنشاء المشتريات',
                    'da' => 'Køb Oprettet',
                    'de' => 'Kauf Erstellt',
                    'fr' => 'Achat Créé',
                    'he' => 'רכישה נוצרה',
                    'it' => 'Acquisto Creato',
                    'ja' => '購入が作成されました',
                    'nl' => 'Aankoop Aangemaakt',
                    'pl' => 'Zakup Utworzony',
                    'pt' => 'Compra Criada',
                    'pt-br' => 'Compra Criada',
                    'ru' => 'Покупка Создана',
                    'tr' => 'Satın Alma Oluşturuldu',
                    'zh' => '采购已创建',
                ],
                'lang' => [
                    'en' => 'New Purchase {purchase_reference} from {vendor_name} created by {user_name}.',
                    'es' => 'Nueva compra {purchase_reference} de {vendor_name} creada por {user_name}.',
                    'ar' => 'مشتريات جديدة {purchase_reference} من {vendor_name} تم إنشاؤها بواسطة {user_name}.',
                    'da' => 'Nyt køb {purchase_reference} fra {vendor_name} oprettet af {user_name}.',
                    'de' => 'Neuer Kauf {purchase_reference} von {vendor_name} erstellt von {user_name}.',
                    'fr' => 'Nouvel achat {purchase_reference} de {vendor_name} créé par {user_name}.',
                    'he' => 'רכישה חדשה {purchase_reference} מ-{vendor_name} נוצרה על ידי {user_name}.',
                    'it' => 'Nuovo acquisto {purchase_reference} da {vendor_name} creato da {user_name}.',
                    'ja' => '{vendor_name} からの新しい購入 {purchase_reference} が {user_name} によって作成されました。',
                    'nl' => 'Nieuwe aankoop {purchase_reference} van {vendor_name} gemaakt door {user_name}.',
                    'pl' => 'Nowy zakup {purchase_reference} od {vendor_name} utworzony przez {user_name}.',
                    'pt' => 'Nova compra {purchase_reference} de {vendor_name} criada por {user_name}.',
                    'pt-br' => 'Nova compra {purchase_reference} de {vendor_name} criada por {user_name}.',
                    'ru' => 'Новая покупка {purchase_reference} от {vendor_name} создана пользователем {user_name}.',
                    'tr' => '{vendor_name} den yeni satın alma {purchase_reference}, {user_name} tarafından oluşturuldu.',
                    'zh' => '来自 {vendor_name} 的新采购 {purchase_reference} 由 {user_name} 创建。',
                ]
            ],
        ];

        foreach ($notifications as $k => $n) {
            $slugWithUser = $k . '_' . $user->id;
            $template = NotificationTemplate::where('slug', $slugWithUser)
                ->where('created_by', $user->id)
                ->first();
                
            if (!$template) {
                try {
                    $template = NotificationTemplate::create([
                        'name' => $n,
                        'slug' => $slugWithUser,
                        'variables' => $defaultTemplate[$k]['variables'],
                        'status' => 'active',
                        'created_by' => $user->id,
                    ]);
                } catch (\Exception $e) {
                    // If still fails, skip this template
                    continue;
                }
            }

            foreach ($defaultTemplate[$k]['lang'] as $lang => $content) {
                NotificationTemplateLang::firstOrCreate(
                    [
                        'parent_id' => $template->id,
                        'lang' => $lang,
                    ],
                    [
                        'subject' => $defaultTemplate[$k]['subject'][$lang],
                        'content' => $content,
                        'variables' => $defaultTemplate[$k]['variables'],
                        'created_by' => $user->id,
                    ]
                );
            }
        }
    }
}