import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Minus, Plus, Trash2, Package } from 'lucide-react';

interface CartItem {
    id: number;
    name: string;
    sku: string;
    selling_price: number;
    stock_quantity: number;
    quantity: number;
    line_total: number;
    category: { name: string };
    brand: { name: string };
    unit: { name: string };
    taxes: Array<{ rate: number }>;
}

interface Props {
    items: CartItem[];
    onUpdateQuantity: (productId: number, quantity: number) => void;
    onRemoveItem: (productId: number) => void;
}

export default function ShoppingCart({ items, onUpdateQuantity, onRemoveItem }: Props) {
    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 p-8">
                <Package className="h-12 w-12 mb-4" />
                <p className="text-center">Your cart is empty</p>
                <p className="text-sm text-center">Add products to get started</p>
            </div>
        );
    }

    return (
        <div className="p-4 space-y-4">
            {items.map((item) => (
                <div key={item.id} className="border rounded-lg p-3 bg-white">
                    <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm truncate">{item.name}</h4>
                            <p className="text-xs text-gray-500">SKU: {item.sku}</p>
                            <div className="flex items-center gap-1 mt-1">
                                <Badge variant="secondary" className="text-xs">
                                    {item.category.name}
                                </Badge>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRemoveItem(item.id)}
                            className="text-red-500 hover:text-red-700 p-1"
                        >
                            <Trash2 className="h-3 w-3" />
                        </Button>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                                className="h-8 w-8 p-0"
                            >
                                <Minus className="h-3 w-3" />
                            </Button>
                            
                            <Input
                                type="number"
                                value={item.quantity}
                                onChange={(e) => {
                                    const value = parseInt(e.target.value) || 1;
                                    onUpdateQuantity(item.id, value);
                                }}
                                min="1"
                                max={item.stock_quantity}
                                className="w-16 h-8 text-center text-sm"
                            />
                            
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                                disabled={item.quantity >= item.stock_quantity}
                                className="h-8 w-8 p-0"
                            >
                                <Plus className="h-3 w-3" />
                            </Button>
                        </div>

                        <div className="text-right">
                            <div className="text-sm font-medium">
                                {window.appSettings.formatCurrency(item.line_total)}
                            </div>
                            <div className="text-xs text-gray-500">
                                {window.appSettings.formatCurrency(item.selling_price)} each
                            </div>
                        </div>
                    </div>

                    {/* Stock Warning */}
                    {item.quantity >= item.stock_quantity && (
                        <div className="mt-2 text-xs text-amber-600 bg-amber-50 p-2 rounded">
                            Maximum stock reached ({item.stock_quantity} {item.unit.name})
                        </div>
                    )}

                    {/* Tax Info */}
                    {item.taxes.length > 0 && (
                        <div className="mt-2 text-xs text-gray-500">
                            Tax: {item.taxes.reduce((sum, tax) => sum + tax.rate, 0)}%
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}