import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Package } from 'lucide-react';
import { router } from '@inertiajs/react';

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

interface Props {
    searchTerm: string;
    onAddToCart: (product: Product, quantity?: number) => void;
    cashRegisterId: number;
    products: {
        data: Product[];
        next_page_url: string | null;
        current_page: number;
        last_page: number;
    };
    onSearch: (search: string) => void;
}

export default function ProductGrid({ searchTerm, onAddToCart, cashRegisterId, products, onSearch }: Props) {
    const [loading, setLoading] = useState(false);

    const loadMore = () => {
        if (!loading && products.next_page_url) {
            setLoading(true);
            router.get(products.next_page_url, {}, {
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setLoading(false)
            });
        }
    };

    if (loading && products.data.length === 0) {
        return (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, index) => (
                    <Card key={index} className="animate-pulse">
                        <CardContent className="p-4">
                            <div className="bg-gray-200 h-32 rounded mb-3"></div>
                            <div className="bg-gray-200 h-4 rounded mb-2"></div>
                            <div className="bg-gray-200 h-3 rounded mb-2"></div>
                            <div className="bg-gray-200 h-6 rounded"></div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        );
    }

    return (
        <div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {products.data.map((product) => (
                    <Card 
                        key={product.id} 
                        className="hover:shadow-md transition-shadow cursor-pointer"
                        onClick={() => onAddToCart(product)}
                    >
                        <CardContent className="p-4">
                            {/* Product Image */}
                            <div className="bg-gray-100 rounded-lg h-32 flex items-center justify-center mb-3">
                                {product.image ? (
                                    <img 
                                        src={product.image} 
                                        alt={product.name}
                                        className="w-full h-full rounded-lg"
                                    />
                                ) : (
                                    <Package className="h-12 w-12 text-gray-400" />
                                )}
                            </div>

                            {/* Product Info */}
                            <div className="space-y-2">
                                <h3 className="font-medium text-sm line-clamp-2">{product.name}</h3>
                                <p className="text-xs text-gray-500">SKU: {product.sku}</p>
                                
                                {/* Category and Brand */}
                                <div className="flex flex-wrap gap-1">
                                    <Badge variant="secondary" className="text-xs">
                                        {product.category.name}
                                    </Badge>
                                    <Badge variant="outline" className="text-xs">
                                        {product.brand.name}
                                    </Badge>
                                </div>

                                {/* Price and Stock */}
                                <div className="flex items-center justify-between">
                                    <span className="font-semibold text-lg">
                                        {window.appSettings.formatCurrency(product.selling_price)}
                                    </span>
                                    <Badge 
                                        variant={product.stock_quantity > 10 ? "default" : "destructive"}
                                        className="text-xs"
                                    >
                                        {product.stock_quantity} {product.unit.name}
                                    </Badge>
                                </div>

                                {/* Add to Cart Button */}
                                <Button 
                                    size="sm" 
                                    className="w-full"
                                    disabled={product.stock_quantity === 0}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onAddToCart(product);
                                    }}
                                >
                                    <Plus className="h-3 w-3 mr-1" />
                                    Add to Cart
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Load More Button */}
            {products.next_page_url && (
                <div className="flex justify-center mt-6">
                    <Button 
                        variant="outline" 
                        onClick={loadMore}
                        disabled={loading}
                    >
                        {loading ? 'Loading...' : 'Load More Products'}
                    </Button>
                </div>
            )}

            {/* No Products Message */}
            {products.data.length === 0 && !loading && (
                <div className="text-center py-12">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
                    <p className="text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms' : 'No products available'}
                    </p>
                </div>
            )}
        </div>
    );
}