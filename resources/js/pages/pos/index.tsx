import React, { useState, useEffect } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { PageTemplate } from '@/components/page-template';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShoppingCart, Search, Filter, User, CreditCard, Calculator, Building, Trash2 } from 'lucide-react';
import { toast } from '@/components/custom-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useTranslation } from 'react-i18next';
import ProductGrid from './components/ProductGrid';
import ShoppingCartComponent from './components/ShoppingCart';
import CustomerSelector from './components/CustomerSelector';
import PaymentModal from './components/PaymentModal';
import SessionModal from './components/SessionModal';

interface Product {
    id: number;
    name: string;
    sku: string;
    selling_price: number;
    stock_quantity: number;
    image?: string;
    category: { name: string };
    brand: { name: string };
    unit: { name: string };
    taxes: Array<{ rate: number }>;
}

interface Customer {
    id: number;
    name: string;
    email: string;
    phone: string;
}

interface CartItem extends Product {
    quantity: number;
    line_total: number;
}

interface Branch {
    id: number;
    name: string;
}

interface CashRegister {
    id: number;
    name: string;
    current_balance: number;
    branch: Branch;
}

interface PosSession {
    id: number;
    session_number: string;
    opening_balance: number;
    total_sales: number;
    total_sales_amount: number;
    cash_register: CashRegister;
}

interface Props {
    cashRegisters: CashRegister[];
    defaultCustomer: Customer;
    activeSession: PosSession | null;
    products: {
        data: Product[];
        next_page_url: string | null;
        current_page: number;
        last_page: number;
    };
    categories: Array<{ id: number; name: string }>;
    brands: Array<{ id: number; name: string }>;
    customers: Customer[];
    filters: {
        search?: string;
        category_id?: string;
        brand_id?: string;
    };
}

export default function PosIndex({ cashRegisters, defaultCustomer, activeSession, products, categories, brands, customers, filters }: Props) {
    const { t } = useTranslation();
    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<Customer>(defaultCustomer || (customers.length > 0 ? customers[0] : null));
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedCategory, setSelectedCategory] = useState(filters.category_id || 'all');
    const [selectedBrand, setSelectedBrand] = useState(filters.brand_id || 'all');
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [showSessionModal, setShowSessionModal] = useState(!activeSession);
    const [showDestroyModal, setShowDestroyModal] = useState(false);
    const [currentBalance, setCurrentBalance] = useState('');
    const [currentSession, setCurrentSession] = useState<PosSession | null>(activeSession);

    const addToCart = (product: Product, quantity: number = 1) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.id === product.id);
            
            if (existingItem) {
                return prevCart.map(item =>
                    item.id === product.id
                        ? { 
                            ...item, 
                            quantity: Math.min(item.quantity + quantity, product.stock_quantity),
                            line_total: (Math.min(item.quantity + quantity, product.stock_quantity)) * product.selling_price
                          }
                        : item
                );
            } else {
                return [...prevCart, {
                    ...product,
                    quantity: Math.min(quantity, product.stock_quantity),
                    line_total: Math.min(quantity, product.stock_quantity) * product.selling_price
                }];
            }
        });
    };

    const updateCartItemQuantity = (productId: number, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(productId);
            return;
        }

        setCart(prevCart =>
            prevCart.map(item =>
                item.id === productId
                    ? { 
                        ...item, 
                        quantity: Math.min(quantity, item.stock_quantity),
                        line_total: Math.min(quantity, item.stock_quantity) * item.selling_price
                      }
                    : item
            )
        );
    };

    const removeFromCart = (productId: number) => {
        setCart(prevCart => prevCart.filter(item => item.id !== productId));
    };

    const clearCart = () => {
        setCart([]);
    };

    const calculateSubtotal = () => {
        return cart.reduce((sum, item) => sum + item.line_total, 0);
    };

    const calculateTax = () => {
        return cart.reduce((sum, item) => {
            const itemTax = item.taxes.reduce((tax, taxItem) => {
                if (taxItem.type === 'percentage') {
                    return tax + (item.line_total * taxItem.rate / 100);
                } else { // fixed
                    return tax + (taxItem.rate * item.quantity);
                }
            }, 0);
            return sum + itemTax;
        }, 0);
    };

    const calculateTotal = () => {
        return calculateSubtotal() + calculateTax();
    };

    const handleSessionStart = (session: PosSession) => {
        setCurrentSession(session);
        setShowSessionModal(false);
    };

    const handlePaymentComplete = () => {
        clearCart();
        setShowPaymentModal(false);
    };

    const handleDestroySession = () => {
        setShowDestroyModal(true);
    };

    const confirmDestroySession = () => {
        if (!currentSession) return;
        
        const data = currentBalance ? { current_balance: parseFloat(currentBalance) } : {};
        
        router.delete(route('pos.sessions.destroy', currentSession.id), {
            data: data,
            onSuccess: () => {
                toast.success(t('Session destroyed successfully'));
                setCurrentSession(null);
                setShowSessionModal(true);
                setShowDestroyModal(false);
                setCurrentBalance('');
            },
            onError: () => {
                toast.error(t('Failed to destroy session'));
                setShowDestroyModal(false);
            }
        });
    };

    const handleSearch = () => {
        router.get(route('pos.index'), {
            search: searchTerm || undefined,
            category_id: selectedCategory === 'all' ? undefined : selectedCategory,
            brand_id: selectedBrand === 'all' ? undefined : selectedBrand,
        }, {
            preserveState: true,
            preserveScroll: true
        });
    };

    const handleFilterChange = (type: string, value: string) => {
        const params: any = {
            search: searchTerm || undefined,
            category_id: selectedCategory === 'all' ? undefined : selectedCategory,
            brand_id: selectedBrand === 'all' ? undefined : selectedBrand,
        };
        
        if (type === 'category') {
            params.category_id = value === 'all' ? undefined : value;
            setSelectedCategory(value);
        } else if (type === 'brand') {
            params.brand_id = value === 'all' ? undefined : value;
            setSelectedBrand(value);
        }
        
        router.get(route('pos.index'), params, {
            preserveState: true,
            preserveScroll: true
        });
    };

    if (!currentSession) {
        return (
            <PageTemplate title="POS - Point of Sale" url="/pos">
                <Head title="POS - Point of Sale" />
                <div className="p-6">
                    <SessionModal
                        isOpen={showSessionModal}
                        onClose={() => setShowSessionModal(false)}
                        cashRegisters={cashRegisters}
                        onSessionStart={handleSessionStart}
                    />
                </div>
            </PageTemplate>
        );
    }

    return (
        <PageTemplate title="POS - Point of Sale" url="/pos">
            <Head title="POS - Point of Sale" />
            
            <div className="flex h-screen bg-gray-50">
                {/* Left Panel - Products */}
                <div className="flex-1 flex flex-col">
                    {/* Header */}
                    <div className="bg-white border-b p-4">
                        <div className="flex items-center justify-between mb-4">
                            <h1 className="text-2xl font-bold">{t('Point of Sale')}</h1>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                    <Badge variant="outline">
                                        {t('Session')}: {currentSession.session_number}
                                    </Badge>
                                    <Badge variant="outline">
                                        {currentSession.cash_register.name}
                                    </Badge>
                                    {currentSession.cash_register.branch && (
                                        <Badge variant="outline" className="flex items-center">
                                            <Building className="h-3 w-3 mr-1" />
                                            {currentSession.cash_register.branch.name}
                                        </Badge>
                                    )}
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleDestroySession}
                                    className="text-red-600 hover:text-red-700 ml-4"
                                >
                                    <Trash2 className="h-4 w-4 mr-1" />
                                    {t('Destroy Session')}
                                </Button>
                            </div>
                        </div>
                        
                        {/* Search and Filters */}
                        <div className="flex items-center space-x-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                <Input
                                    placeholder={t('Search products by name or SKU...')}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                                    className="pl-10"
                                />
                            </div>
                            <Select value={selectedCategory} onValueChange={(value) => handleFilterChange('category', value)}>
                                <SelectTrigger className="w-40">
                                    <SelectValue placeholder="Category" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('All Categories')}</SelectItem>
                                    {categories.map((category) => (
                                        <SelectItem key={category.id} value={category.id.toString()}>
                                            {category.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select value={selectedBrand} onValueChange={(value) => handleFilterChange('brand', value)}>
                                <SelectTrigger className="w-40">
                                    <SelectValue placeholder="Brand" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('All Brands')}</SelectItem>
                                    {brands.map((brand) => (
                                        <SelectItem key={brand.id} value={brand.id.toString()}>
                                            {brand.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button variant="outline" size="sm" onClick={handleSearch}>
                                <Search className="h-4 w-4 mr-2" />
                                Search
                            </Button>
                        </div>
                    </div>

                    {/* Products Grid */}
                    <div className="flex-1 overflow-auto p-4">
                        <ProductGrid
                            searchTerm={searchTerm}
                            onAddToCart={addToCart}
                            cashRegisterId={currentSession.cash_register.id}
                            products={products}
                            onSearch={handleSearch}
                        />
                    </div>
                </div>

                {/* Right Panel - Cart and Customer */}
                <div className="w-96 bg-white border-l flex flex-col">
                    {/* Customer Section */}
                    <div className="p-4 border-b">
                        <CustomerSelector
                            selectedCustomer={selectedCustomer}
                            onCustomerSelect={setSelectedCustomer}
                            customers={customers}
                        />
                    </div>

                    {/* Cart Section */}
                    <div className="flex-1 flex flex-col">
                        <div className="p-4 border-b">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold flex items-center">
                                    <ShoppingCart className="h-4 w-4 mr-2" />
                                    {t('Cart')} ({cart.length})
                                </h3>
                                {cart.length > 0 && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={clearCart}
                                    >
                                        {t('Clear')}
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 overflow-auto">
                            <ShoppingCartComponent
                                items={cart}
                                onUpdateQuantity={updateCartItemQuantity}
                                onRemoveItem={removeFromCart}
                            />
                        </div>

                        {/* Totals and Checkout */}
                        <div className="p-4 border-t bg-gray-50">
                            <div className="space-y-2 mb-4">
                                <div className="flex justify-between text-sm">
                                    <span>{t('Subtotal')}:</span>
                                    <span>{window.appSettings.formatCurrency(calculateSubtotal())}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span>{t('Tax')}:</span>
                                    <span>{window.appSettings.formatCurrency(calculateTax())}</span>
                                </div>
                                <Separator />
                                <div className="flex justify-between font-semibold">
                                    <span>{t('Total')}:</span>
                                    <span>{window.appSettings.formatCurrency(calculateTotal())}</span>
                                </div>
                            </div>

                            <Button
                                className="w-full"
                                size="lg"
                                disabled={cart.length === 0 || !selectedCustomer}
                                onClick={() => {
                                    if (!selectedCustomer) {
                                        toast.error(t('Please select a customer before checkout'));
                                        return;
                                    }
                                    setShowPaymentModal(true);
                                }}
                            >
                                <CreditCard className="h-4 w-4 mr-2" />
                                {t('Checkout')}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Payment Modal */}
            <PaymentModal
                isOpen={showPaymentModal}
                onClose={() => setShowPaymentModal(false)}
                cart={cart}
                customer={selectedCustomer}
                cashRegister={currentSession.cash_register}
                subtotal={calculateSubtotal()}
                tax={calculateTax()}
                total={calculateTotal()}
                onPaymentComplete={handlePaymentComplete}
            />

            {/* Destroy Session Modal */}
            <Dialog open={showDestroyModal} onOpenChange={setShowDestroyModal}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t('Destroy Session')}</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-6">
                        <p className="text-gray-600">
                            {t('Are you sure you want to destroy this session? This action cannot be undone.')}
                        </p>
                        
                        <div>
                            <Label htmlFor="currentBalance">{t('Current Balance')} <span className="text-red-500">*</span></Label>
                            <Input
                                id="currentBalance"
                                type="number"
                                value={currentBalance}
                                onChange={(e) => setCurrentBalance(e.target.value)}
                                placeholder={t('Enter current cash register balance')}
                                step="0.01"
                                min="0"
                                className="mt-1"
                                required
                            />
                        </div>
                        
                        <div className="flex space-x-3">
                            <Button 
                                variant="outline" 
                                onClick={() => {
                                    setShowDestroyModal(false);
                                    setCurrentBalance('');
                                }}
                                className="flex-1"
                            >
                                {t('Cancel')}
                            </Button>
                            <Button 
                                variant="destructive" 
                                onClick={confirmDestroySession}
                                disabled={!currentBalance || parseFloat(currentBalance) < 0}
                                className="flex-1"
                            >
                                {t('Destroy Session')}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </PageTemplate>
    );
}