
import React, { useState, useMemo, useEffect } from 'react';
import { Asset, AssetTransaction } from '../types.ts';
import TradingViewWidget from './TradingViewWidget.tsx';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface AssetsViewProps {
  assets: Asset[];
  onAddAsset: (asset: Asset) => void;
  onDeleteAsset: (id: string) => void;
  onUpdateAsset: (asset: Asset) => void;
  onAssetTransaction: (transaction: AssetTransaction) => void;
  transactionsHistory: AssetTransaction[];
  onDeleteTransactionHistory: (id: string) => void;
}

const RefreshIcon: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
);

const TrendingUpIcon: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 0 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941" />
  </svg>
);

const TrendingDownIcon: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6 9 12.75l4.286-4.286a11.948 11.948 0 0 1 4.306 6.43l.776 2.898m0 0 3.182-5.511m-3.182 5.51-5.511-3.181" />
  </svg>
);

const ChartBarIcon: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5m.75-9 3-3 2.148 2.148A12.061 12.061 0 0 1 16.5 7.605" />
  </svg>
);

const XMarkIcon: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
  </svg>
);

const GridIcon: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
  </svg>
);

const ListBulletIcon: React.FC<{className?: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
  </svg>
);


// Comprehensive Map for EGX ISINs to Tickers
const KNOWN_ISINS: Record<string, string> = {
    'EGS42111C012': 'EFIH', // e-finance
    'EGS30901C010': 'COMI', // CIB
    'EGS69101C011': 'HRHO', // EFG Hermes
    'EGS60121C018': 'ESRS', // Ezz Steel
    'EGS38191C010': 'ETEL', // Telecom Egypt
    'EGS72901C011': 'FWRY', // Fawry
    'EGS65851C015': 'SWDY', // Elsewedy Electric
    'EGS673T1C012': 'MNHD', // Madinet Masr
    'EGS70001C015': 'TMGH', // TMG Holding
    'EGS655L1C012': 'AMOC', // AMOC
    'EGS60041C018': 'ABUK', // Abu Qir Fertilizers
    'EGS60081C014': 'SKPC', // Sidi Kerir
    'EGS48031C016': 'EKHO', // Egypt Kuwait Holding
    'EGS305I1C011': 'MFPC', // MOPCO
    'EGS32221C015': 'HELI', // Heliopolis Housing
    'EGS21451C012': 'ORAS', // Orascom Construction
    'EGS512O1C012': 'GBCO', // GB Corp
    'EGS37091C013': 'ORWE', // Oriental Weavers
    'EGS3C431C013': 'CIEB', // Credit Agricole
    'EGS30651C013': 'JUFO', // Juhayna
    'EGS23301C017': 'ADIB', // Abu Dhabi Islamic Bank
    'EGS70431C015': 'PHDC', // Palm Hills
    'EGS65041C013': 'ALCN', // Alexandria Containers
    'EGS380S1C017': 'ETEL', // Telecom Egypt Variant
};

// Robust Fetch with Multiple Proxies
const fetchWithProxies = async (targetUrl: string, responseType: 'json' | 'text' = 'json') => {
    const encodedUrl = encodeURIComponent(targetUrl);
    const strategies = [
        // 1. AllOrigins Raw (Usually most reliable for free tiers)
        async () => {
                const res = await fetch(`https://api.allorigins.win/raw?url=${encodedUrl}`);
                if(!res.ok) throw new Error('Status ' + res.status);
                return responseType === 'json' ? res.json() : res.text();
        },
        // 2. CORSProxy.io
        async () => {
            const res = await fetch(`https://corsproxy.io/?${encodedUrl}`);
            if(!res.ok) throw new Error('Status ' + res.status);
            return responseType === 'json' ? res.json() : res.text();
        },
        // 3. ThingProxy
        async () => {
             const res = await fetch(`https://thingproxy.freeboard.io/fetch/${targetUrl}`);
             if(!res.ok) throw new Error('Status ' + res.status);
             return responseType === 'json' ? res.json() : res.text();
        }
    ];

    for (const strategy of strategies) {
        try {
            const data = await strategy();
            if (data) return data;
        } catch (e) { continue; }
    }
    return null;
};

export const AssetsView: React.FC<AssetsViewProps> = ({
    assets, onAddAsset, onDeleteAsset, onUpdateAsset, onAssetTransaction, transactionsHistory, onDeleteTransactionHistory
}) => {
    const { t, locale } = useLanguage();
    // Market Prices State
    const [prices, setPrices] = useState({
        gold24: 0,
        gold21: 0,
        usd: 0,
        sar: 0
    });
    
    const formatNumber = (num: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(num);

    const [stockPrices, setStockPrices] = useState<Record<string, { price: number, source: string }>>({});
    const [expandedChartAssetId, setExpandedChartAssetId] = useState<string | null>(null);

    // View Mode State
    const [viewMode, setViewMode] = useState<'grid' | 'table'>(() => {
        return (localStorage.getItem('cashflow-assets-view') as 'grid' | 'table') || 'grid';
    });

    useEffect(() => {
        localStorage.setItem('cashflow-assets-view', viewMode);
    }, [viewMode]);

    useEffect(() => {
        try {
            const savedPrices = localStorage.getItem('cashflow-market-prices');
            if (savedPrices) setPrices(JSON.parse(savedPrices));
            const savedStockPrices = localStorage.getItem('cashflow-stock-prices');
            if (savedStockPrices) setStockPrices(JSON.parse(savedStockPrices));
        } catch (e) { console.error(e); }
    }, []);

    useEffect(() => {
        localStorage.setItem('cashflow-market-prices', JSON.stringify(prices));
    }, [prices]);

    useEffect(() => {
        localStorage.setItem('cashflow-stock-prices', JSON.stringify(stockPrices));
    }, [stockPrices]);
    
    const uniqueStocks = useMemo(() => {
        const map = new Map<string, { name: string, ticker?: string }>();
        assets.forEach(a => {
            if (a.type === 'stock') {
                const key = a.ticker || a.name;
                if (!map.has(key)) {
                    map.set(key, { name: a.name, ticker: a.ticker });
                }
            }
        });
        return Array.from(map.values());
    }, [assets]);

    // UI States
    const [isAdding, setIsAdding] = useState(false);
    const [newAsset, setNewAsset] = useState<Partial<Asset>>({ type: 'gold', amount: 0, purchasePriceUnit: 0, purchaseDate: new Date().toISOString().split('T')[0], interestFrequency: 'yearly', interestType: 'simple' });
    const [previewData, setPreviewData] = useState<{ price: number, currency: string, name: string, symbol?: string, source?: string } | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
    const [sellingAsset, setSellingAsset] = useState<Asset | null>(null);
    const [sellAmount, setSellAmount] = useState<string>('');
    const [sellPrice, setSellPrice] = useState<string>('');
    const [sellTotal, setSellTotal] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);

    // --- Helper Functions ---

    const fetchStockPrice = async (inputTicker: string) => {
        let originalInput = inputTicker.trim().toUpperCase();
        
        // --- FIX: Robust input handling ---
        // Strip prefixes like "EGX:", "EGX ", "EGYPT:" to handle user input like "EGX:ALCN"
        originalInput = originalInput.replace(/^(EGX|EGYPT)[:\s]*/i, '');
        
        let cleanInput = originalInput.replace(/[^A-Z0-9]/g, '');
        let resolvedTicker = '';
        const isISIN = cleanInput.startsWith('EGS');

        // -----------------------------------------
        // STEP 1: RESOLVE INPUT TO TICKER (Name/ISIN -> Ticker)
        // -----------------------------------------
        
        // A. Check Local Map (Fastest & Safest for ISIN)
        if (isISIN && KNOWN_ISINS[cleanInput]) {
            resolvedTicker = KNOWN_ISINS[cleanInput];
        }

        // B. Check TradingView Search API (Name & ISIN Resolution)
        if (!resolvedTicker) {
            try {
                const query = encodeURIComponent(isISIN ? cleanInput : originalInput);
                // Try EGX first
                let tvSearchUrl = `https://symbol-search.tradingview.com/symbol_search/v3/?text=${query}&hl=en&exchange=EGX&lang=en&domain=production`;
                let searchRes = await fetchWithProxies(tvSearchUrl, 'json');
                
                // If empty, try broader search
                if ((!Array.isArray(searchRes) || searchRes.length === 0)) {
                    tvSearchUrl = `https://symbol-search.tradingview.com/symbol_search/v3/?text=${query}&hl=en&lang=en&domain=production`;
                    searchRes = await fetchWithProxies(tvSearchUrl, 'json');
                }

                if (Array.isArray(searchRes) && searchRes.length > 0) {
                    // Take the first result that looks like an Egyptian stock
                    const match = searchRes.find((r:any) => r.exchange === 'EGX' || r.country === 'EG') || searchRes[0];
                    if (match.symbol) {
                        resolvedTicker = match.symbol; // e.g. EFIH
                    }
                }
            } catch (e) { 
                console.warn("TV Symbol Search failed", e); 
            }
        }

        // C. Fallback: If still no resolved ticker and input looks like a ticker
        if (!resolvedTicker && !isISIN && cleanInput.length > 0) {
            resolvedTicker = cleanInput;
        }

        // -----------------------------------------
        // STRATEGY 1: TradingView Scanner API (The "Pro" Source - Matches Widget)
        // -----------------------------------------
        if (resolvedTicker) {
            try {
                // Using scanner API to get the exact data used by the widget
                const scannerUrl = 'https://scanner.tradingview.com/egypt/scan';
                const body = JSON.stringify({
                    symbols: { tickers: [`EGX:${resolvedTicker}`], query: { types: [] } },
                    columns: ["close", "description", "currency", "change", "change_abs"]
                });

                // Try via proxy since Scanner API is POST and strict on CORS from browsers
                const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(scannerUrl)}`;
                
                const res = await fetch(proxyUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: body
                });

                if (res.ok) {
                    const json = await res.json();
                    if (json.data && json.data.length > 0) {
                        const d = json.data[0].d;
                        // d[0] is close price, d[1] description, d[2] currency
                        return {
                            price: Number(d[0]),
                            name: d[1] || resolvedTicker,
                            currency: d[2] || 'EGP',
                            symbol: resolvedTicker,
                            source: 'TradingView API'
                        };
                    }
                }
            } catch (e) { console.warn("TV Scanner API failed", e); }
        }

        // -----------------------------------------
        // STRATEGY 2: TradingView Page Scraping (Primary Fallback)
        // -----------------------------------------
        if (resolvedTicker) {
            try {
                const tvUrl = `https://www.tradingview.com/symbols/EGX-${resolvedTicker}/`;
                const html = await fetchWithProxies(tvUrl, 'text');
                if (html && typeof html === 'string') {
                    // 1. Try JSON-LD (Best structured data)
                    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
                    if (jsonLdMatch) {
                        try {
                            const data = JSON.parse(jsonLdMatch[1]);
                            // data can be array or object
                            const product = Array.isArray(data) ? data.find((i: any) => i['@type'] === 'Product') : data;
                            
                            if (product && product.offers && product.offers.price) {
                                return {
                                    price: Number(product.offers.price),
                                    currency: product.offers.priceCurrency || 'EGP',
                                    name: product.name,
                                    symbol: resolvedTicker,
                                    source: 'TradingView Web'
                                };
                            }
                        } catch(jsonErr) {}
                    }
                    
                    // 2. Try HTML Classes (Last resort scraping)
                    const priceMatch = html.match(/class="[^"]*last-[^"]*"[^>]*>([0-9.]+)</);
                    if (priceMatch && priceMatch[1]) {
                         return {
                            price: Number(priceMatch[1]),
                            currency: 'EGP',
                            name: resolvedTicker,
                            symbol: resolvedTicker,
                            source: 'TradingView Web'
                        };
                    }
                }
            } catch (e) { console.warn("TradingView Scraping failed", e); }
        }

        // -----------------------------------------
        // STRATEGY 3: Mubasher (Secondary Fallback)
        // -----------------------------------------
        if (resolvedTicker) {
            try {
                const searchUrl = `https://www.mubasher.info/api/1/stocks/autocomplete?term=${resolvedTicker}&country=eg`;
                const results = await fetchWithProxies(searchUrl, 'json');
                
                if (Array.isArray(results) && results.length > 0) {
                    const targetSymbol = results[0].symbol;
                    const detailsUrl = `https://www.mubasher.info/api/1/stocks/${targetSymbol}?country=eg`;
                    const details = await fetchWithProxies(detailsUrl, 'json');
                    if (details) {
                        const price = details.lastPrice || details.last || details.close || details.previousClose;
                        if (price > 0) {
                            return {
                                price: Number(price),
                                currency: 'EGP',
                                name: details.nameAr || details.englishName,
                                symbol: resolvedTicker,
                                source: 'Mubasher'
                            };
                        }
                    }
                }
            } catch (e) { console.warn("Mubasher failed", e); }
        }

        // -----------------------------------------
        // STRATEGY 4: Investing.com (Tertiary Fallback)
        // -----------------------------------------
        try {
             const query = resolvedTicker || cleanInput;
             const invSearchUrl = `https://www.investing.com/search/?q=${query}`;
             const html = await fetchWithProxies(invSearchUrl, 'text');
             
             if (html && typeof html === 'string') {
                 // A. Check for Direct Redirect Page (Instrument Page)
                 const priceMatch = html.match(/data-test="instrument-price-last"[^>]*>[\s\n]*([0-9.,]+)[\s\n]*</);
                 if (priceMatch && priceMatch[1]) {
                     return {
                        price: Number(priceMatch[1].replace(/,/g, '')),
                        currency: 'EGP',
                        name: query,
                        symbol: resolvedTicker || query,
                        source: 'Investing.com'
                    };
                 }

                 // B. Check Search Results List
                 const listMatch = html.match(/class="[^"]*symbol_last[^"]*">([0-9.,]+)/);
                 if (listMatch && listMatch[1]) {
                      return {
                         price: Number(listMatch[1].replace(/,/g, '')),
                         currency: 'EGP',
                         name: query,
                         symbol: resolvedTicker || query,
                         source: 'Investing.com'
                     };
                 }
             }
        } catch(e) { console.warn("Investing.com failed", e); }

        return null;
    };

    const fetchCurrenciesAndGold = async () => {
        let usdToEgp = 0;
        let sarToEgp = 0;
        
        // 1. Try Ta3weem for USD (Primary)
        try {
            const ta3weemUrl = 'https://ta3weem.com/ar/currency-exchange-rates/USD-EGP';
            const html = await fetchWithProxies(ta3weemUrl, 'text');
            if (typeof html === 'string') {
                const sellMatch = html.match(/أفضل\s+سعر\s+بيع[\s\S]*?([\d]+\.[\d]+)/);
                if (sellMatch && sellMatch[1]) {
                    usdToEgp = parseFloat(sellMatch[1]);
                } else {
                    const generalMatch = html.match(/1\s*دولار\s*=\s*([\d]+\.[\d]+)/);
                    if (generalMatch && generalMatch[1]) {
                        usdToEgp = parseFloat(generalMatch[1]);
                    }
                }
            }
        } catch (e) { console.warn("Ta3weem USD fetch failed", e); }

        // 2. Fetch API (Fallback & SAR Baseline)
        try {
            const resCurrency = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
            if(resCurrency.ok) {
                const dataCurrency = await resCurrency.json();
                if (!usdToEgp) {
                    usdToEgp = dataCurrency.rates.EGP;
                }
                const apiUsdToSar = dataCurrency.rates.SAR;
                if (apiUsdToSar) {
                    sarToEgp = usdToEgp / apiUsdToSar;
                }
            }
        } catch (e) { console.warn("Currency API failed", e); }
        
        let gold24 = 0;
        let gold21 = 0;

        try {
            const resGold = await fetch('https://data-asg.goldprice.org/dbXRates/USD');
            if(resGold.ok) {
                const dataGold = await resGold.json();
                if(dataGold.items && dataGold.items.length > 0) {
                    const xauPrice = dataGold.items[0].xauPrice;
                    const gram24Usd = xauPrice / 31.1035;
                    if (usdToEgp > 0) {
                        gold24 = gram24Usd * usdToEgp;
                        gold21 = gold24 * 0.875;
                    }
                }
            }
        } catch (goldError) {
            console.warn("Failed to fetch gold price", goldError);
        }

        return { usdToEgp, sarToEgp, gold24, gold21 };
    };

    const fetchOnlinePrices = async (manual = true) => {
        if (isLoading) return;
        setIsLoading(true);
        try {
            const { usdToEgp, sarToEgp, gold24, gold21 } = await fetchCurrenciesAndGold();

            const fetchedStockPrices: Record<string, { price: number, source: string }> = {};
            
            await Promise.all(uniqueStocks.map(async (stock) => {
                if (stock.ticker) {
                    const data = await fetchStockPrice(stock.ticker);
                    if (data) {
                        const key = stock.ticker || stock.name;
                        fetchedStockPrices[key] = { price: data.price, source: data.source || 'Unknown' };
                    }
                }
            }));

            setStockPrices(prev => ({ ...prev, ...fetchedStockPrices }));

            setPrices(prev => ({
                ...prev,
                usd: Number(usdToEgp.toFixed(2)),
                sar: Number(sarToEgp.toFixed(2)),
                gold24: gold24 > 0 ? Number(gold24.toFixed(2)) : prev.gold24,
                gold21: gold21 > 0 ? Number(gold21.toFixed(2)) : prev.gold21,
            }));
            
            if (manual) alert(t('alerts.success'));
        } catch (e) {
            console.error(e);
            if (manual) alert(t('alerts.error'));
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchOnlinePrices(false);
        const intervalId = setInterval(() => fetchOnlinePrices(false), 60000);
        return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uniqueStocks]);

    const getGoldPrice = (asset: Asset) => {
        const desc = (asset.name + ' ' + (asset.details || '')).toLowerCase();
        if (desc.includes('21')) return prices.gold21;
        return prices.gold24; // Default to 24k
    };

    const calculateCurrentValue = (asset: Asset) => {
        if (asset.type === 'local_currency') {
            if (asset.annualInterestRate && asset.purchaseDate) {
                 const principal = asset.amount;
                 const rate = asset.annualInterestRate / 100;
                 const start = new Date(asset.purchaseDate);
                 const now = new Date();
                 const diffTime = now.getTime() - start.getTime();
                 const diffDays = diffTime / (1000 * 60 * 60 * 24);
                 
                 if (diffDays <= 0) return principal;

                 const years = diffDays / 365.25;

                 if (asset.interestType === 'simple') {
                     return principal * (1 + (rate * years));
                 } else {
                     let n = 1;
                     if (asset.interestFrequency === 'daily') n = 365;
                     else if (asset.interestFrequency === 'monthly') n = 12;
                     const amountWithInterest = principal * Math.pow((1 + rate/n), (n * years));
                     return amountWithInterest;
                 }
            }
            return asset.amount;
        }
        if (asset.type === 'gold') {
            const price = getGoldPrice(asset);
            return asset.amount * (price || asset.purchasePriceUnit);
        }
        if (asset.type === 'foreign_currency') {
            if (asset.name.toLowerCase().includes('usd') || asset.name.includes('دولار')) return asset.amount * (prices.usd || asset.purchasePriceUnit);
            if (asset.name.toLowerCase().includes('sar') || asset.name.includes('ريال')) return asset.amount * (prices.sar || asset.purchasePriceUnit);
            return asset.amount * asset.purchasePriceUnit;
        }
        if (asset.type === 'stock') {
            const key = asset.ticker || asset.name;
            const currentData = stockPrices[key];
            const currentPrice = currentData ? currentData.price : undefined;
            return asset.amount * (currentPrice ? currentPrice : asset.purchasePriceUnit);
        }
        return asset.amount * asset.purchasePriceUnit;
    };

    const totalPortfolioValue = useMemo(() => {
        return assets.reduce((sum, asset) => sum + calculateCurrentValue(asset), 0);
    }, [assets, prices, stockPrices]);

    const portfolioDistribution = useMemo(() => {
        const dist = [
            { name: t('assets.types.gold'), value: 0, color: '#EAB308', type: 'gold' },
            { name: t('assets.types.stock'), value: 0, color: '#6366F1', type: 'stock' },
            { name: t('assets.types.foreign_currency'), value: 0, color: '#22C55E', type: 'foreign_currency' },
            { name: t('assets.types.local_currency'), value: 0, color: '#14B8A6', type: 'local_currency' }
        ];

        assets.forEach(asset => {
            const val = calculateCurrentValue(asset);
            const item = dist.find(d => d.type === asset.type);
            if (item) item.value += val;
        });

        return dist.filter(d => d.value > 0);
    }, [assets, prices, stockPrices, t]);

    const handleCheckTicker = async () => {
        if (!newAsset.ticker) return;
        setIsLoading(true);
        setPreviewData(null);
        setPreviewError(null);
        
        const data = await fetchStockPrice(newAsset.ticker);
        setIsLoading(false);
        
        if (data) {
             setPreviewData(data);
             
             if (data.symbol && data.symbol !== newAsset.ticker && !data.symbol.startsWith('EGS')) {
                 setNewAsset(prev => ({...prev, ticker: data.symbol}));
             }
             
             if (!newAsset.name || newAsset.name === newAsset.ticker) {
                 setNewAsset(prev => ({...prev, name: data.name}));
             }

             if (!newAsset.purchasePriceUnit) {
                 setNewAsset(prev => ({...prev, purchasePriceUnit: Number(data.price.toFixed(2))}));
             }
        } else {
            setPreviewError(t('alerts.error'));
        }
    };

    const handleAddSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newAsset.name || !newAsset.amount || (newAsset.type !== 'local_currency' && !newAsset.purchasePriceUnit)) return;
        
        const finalTicker = newAsset.ticker ? newAsset.ticker.trim().toUpperCase().replace(/^(EGX|EGYPT)[:\s]*/i, '') : undefined;
        const finalPriceUnit = newAsset.type === 'local_currency' ? 1 : Number(newAsset.purchasePriceUnit);

        const assetToAdd: Asset = {
            id: '', 
            type: newAsset.type as any,
            name: newAsset.name,
            ticker: finalTicker,
            amount: Number(newAsset.amount),
            purchasePriceUnit: finalPriceUnit,
            purchaseDate: newAsset.purchaseDate || new Date().toISOString().split('T')[0],
            details: newAsset.details,
            annualInterestRate: newAsset.annualInterestRate,
            interestFrequency: newAsset.interestFrequency || 'yearly',
            interestType: newAsset.interestType || 'simple',
            lastInterestCalculationDate: new Date().toISOString().split('T')[0] 
        };

        onAddAsset(assetToAdd);

        if (assetToAdd.type === 'stock' && assetToAdd.ticker) {
            const tickerKey = assetToAdd.ticker;
            if (previewData && previewData.price) {
                setStockPrices(prev => ({ ...prev, [tickerKey]: { price: previewData.price, source: previewData.source || 'Manual' } }));
            } else {
                fetchStockPrice(tickerKey).then(data => {
                    if (data) {
                        setStockPrices(prev => ({ ...prev, [tickerKey]: { price: data.price, source: data.source || 'Fetch' } }));
                    }
                });
            }
        }

        setIsAdding(false);
        setNewAsset({ type: 'gold', amount: 0, purchasePriceUnit: 0, purchaseDate: new Date().toISOString().split('T')[0], interestFrequency: 'yearly', interestType: 'simple' });
        setPreviewData(null);
        setPreviewError(null);
    };

    const handleSellSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!sellingAsset || !sellAmount || (!sellPrice && !sellTotal)) return;

        const amountToSell = Number(sellAmount);
        const unitPrice = sellPrice ? Number(sellPrice) : (Number(sellTotal) / amountToSell);
        const totalVal = sellTotal ? Number(sellTotal) : (amountToSell * unitPrice);

        if (amountToSell > sellingAsset.amount) {
            alert('Amount exceeds available!');
            return;
        }

        const tx: AssetTransaction = {
            id: '', 
            assetId: sellingAsset.id,
            assetName: sellingAsset.name,
            type: 'sell',
            amount: amountToSell,
            priceUnit: unitPrice,
            totalValue: totalVal,
            date: new Date().toISOString().split('T')[0],
            notes: t('assets.sell_transfer')
        };

        onAssetTransaction(tx);
        
        const existingLocal = assets.find(a => a.type === 'local_currency');
        if (existingLocal) {
             onUpdateAsset({ ...existingLocal, amount: existingLocal.amount + totalVal });
        } else {
             onAddAsset({
                 id: '', 
                 type: 'local_currency',
                 name: 'Local Savings (EGP)',
                 amount: totalVal,
                 purchasePriceUnit: 1,
                 purchaseDate: new Date().toISOString().split('T')[0],
             });
        }

        setSellingAsset(null);
        setSellAmount('');
        setSellPrice('');
        setSellTotal('');
    };

    const handleUpdateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingAsset) {
            const updatedTicker = editingAsset.ticker ? editingAsset.ticker.trim().toUpperCase().replace(/^(EGX|EGYPT)[:\s]*/i, '') : undefined;
             const finalPriceUnit = editingAsset.type === 'local_currency' ? 1 : Number(editingAsset.purchasePriceUnit);
            onUpdateAsset({
                ...editingAsset,
                ticker: updatedTicker,
                purchasePriceUnit: finalPriceUnit
            });
            setEditingAsset(null);
        }
    };

    const toggleChart = (assetId: string) => {
        setExpandedChartAssetId(prev => prev === assetId ? null : assetId);
    };

    return (
        <div className="space-y-8 pb-10">
            {/* Market Prices Bar */}
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-lg space-y-4 border border-gray-100 dark:border-gray-700">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-700 pb-2">
                    <div className="flex items-center gap-3">
                        <h3 className="text-lg font-bold text-teal-600 dark:text-teal-400">{t('assets.market_prices')}</h3>
                        <div className="flex items-center bg-teal-50 dark:bg-teal-900/30 rounded-full px-2 py-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse rtl:ml-2 ltr:mr-2"></div>
                            <span className="text-xs text-teal-700 dark:text-teal-300 font-medium">{t('assets.auto_update')}</span>
                        </div>
                        <button 
                            onClick={() => fetchOnlinePrices(true)} 
                            disabled={isLoading}
                            className="bg-teal-50 dark:bg-teal-900/50 text-teal-600 dark:text-teal-400 p-2 rounded-full hover:bg-teal-100 dark:hover:bg-teal-800 transition-all shadow-sm disabled:opacity-50"
                            title={t('assets.auto_update')}
                        >
                            <RefreshIcon className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                    <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-1.5 rounded-lg font-bold shadow-md text-sm md:text-base">
                        {t('assets.total_portfolio')}: {formatNumber(totalPortfolioValue)} {t('common.currency_egp')}
                    </div>
                </div>

                <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
                    <div className="flex flex-col items-center bg-yellow-50 dark:bg-yellow-900/10 p-3 rounded-lg border border-yellow-100 dark:border-yellow-900/30 min-w-[100px]">
                        <a href="https://ta3weem.com/ar/gold-data-sources/btc" target="_blank" rel="noopener noreferrer" className="text-xs text-yellow-700 dark:text-yellow-400 mb-1 font-bold hover:underline cursor-pointer">{t('assets.gold_24')}</a>
                        <input type="number" className="p-1.5 border border-yellow-200 dark:border-yellow-800 rounded w-24 text-center font-semibold text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-yellow-400 outline-none transition" value={prices.gold24 || ''} onChange={e => setPrices({...prices, gold24: Number(e.target.value)})} placeholder="0" />
                    </div>
                    <div className="flex flex-col items-center bg-yellow-50 dark:bg-yellow-900/10 p-3 rounded-lg border border-yellow-100 dark:border-yellow-900/30 min-w-[100px]">
                        <a href="https://ta3weem.com/ar/gold-data-sources/btc" target="_blank" rel="noopener noreferrer" className="text-xs text-yellow-700 dark:text-yellow-400 mb-1 font-bold hover:underline cursor-pointer">{t('assets.gold_21')}</a>
                        <input type="number" className="p-1.5 border border-yellow-200 dark:border-yellow-800 rounded w-24 text-center font-semibold text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-yellow-400 outline-none transition" value={prices.gold21 || ''} onChange={e => setPrices({...prices, gold21: Number(e.target.value)})} placeholder="0" />
                    </div>
                    <div className="flex flex-col items-center bg-green-50 dark:bg-green-900/10 p-3 rounded-lg border border-green-100 dark:border-green-900/30 min-w-[100px]">
                        <a href="https://ta3weem.com/ar/currency-exchange-rates/USD-EGP" target="_blank" rel="noopener noreferrer" className="text-xs text-green-700 dark:text-green-400 mb-1 font-bold hover:underline cursor-pointer">{t('assets.usd')}</a>
                        <input type="number" className="p-1.5 border border-green-200 dark:border-green-800 rounded w-24 text-center font-semibold text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-green-400 outline-none transition" value={prices.usd || ''} onChange={e => setPrices({...prices, usd: Number(e.target.value)})} placeholder="0" />
                    </div>
                    <div className="flex flex-col items-center bg-green-50 dark:bg-green-900/10 p-3 rounded-lg border border-green-100 dark:border-green-900/30 min-w-[100px]">
                        <label className="text-xs text-green-700 dark:text-green-400 mb-1 font-bold">{t('assets.sar')}</label>
                        <input type="number" className="p-1.5 border border-green-200 dark:border-green-800 rounded w-24 text-center font-semibold text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-green-400 outline-none transition" value={prices.sar || ''} onChange={e => setPrices({...prices, sar: Number(e.target.value)})} placeholder="0" />
                    </div>

                    {uniqueStocks.map(stock => {
                        const key = stock.ticker || stock.name;
                        const displayName = stock.ticker ? `${stock.ticker}` : stock.name;
                        const stockData = stockPrices[key];
                        return (
                         <div key={key} className="flex flex-col items-center bg-indigo-50 dark:bg-indigo-900/10 p-3 rounded-lg border border-indigo-100 dark:border-indigo-900/30 min-w-[100px]">
                            <label className="text-xs text-indigo-700 dark:text-indigo-400 mb-1 font-bold truncate w-24 text-center" title={stock.name}>{displayName}</label>
                            <input 
                                type="number" 
                                className="p-1.5 border border-indigo-200 dark:border-indigo-800 rounded w-24 text-center font-semibold text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-indigo-400 outline-none transition" 
                                value={stockData ? stockData.price : ''} 
                                onChange={e => setStockPrices(prev => ({...prev, [key]: { price: Number(e.target.value), source: 'Manual' }}))} 
                                placeholder="Price" 
                            />
                            {stockData && stockData.source && <span className="text-[9px] text-gray-400 mt-1">{stockData.source}</span>}
                        </div>
                    )})}
                </div>
            </div>

            {/* Portfolio Distribution Chart */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700">
                <h3 className="text-xl font-bold mb-6 text-gray-800 dark:text-white border-b border-gray-100 dark:border-gray-700 pb-2">
                    {t('assets.distribution')}
                </h3>
                <div className="h-[300px] w-full flex flex-col md:flex-row items-center justify-center gap-8">
                    {portfolioDistribution.length > 0 ? (
                        <>
                            <div className="h-full w-full md:w-1/2 min-h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={portfolioDistribution}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {portfolioDistribution.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                                            ))}
                                        </Pie>
                                        <Tooltip 
                                            formatter={(value: number) => formatNumber(value) + ' ' + t('common.currency_egp')}
                                            contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '0.5rem', color: '#f3f4f6' }}
                                            itemStyle={{ color: '#f3f4f6' }}
                                        />
                                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            {/* Summary Statistics Side */}
                            <div className="w-full md:w-1/2 space-y-4">
                                {portfolioDistribution.map((item) => (
                                    <div key={item.name} className="flex justify-between items-center p-3 rounded-lg bg-gray-50 dark:bg-gray-700/30">
                                        <div className="flex items-center gap-3">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                                            <span className="text-gray-700 dark:text-gray-300 font-medium">{item.name}</span>
                                        </div>
                                        <div className="text-right rtl:text-right ltr:text-left">
                                            <div className="font-bold text-gray-900 dark:text-white">{formatNumber(item.value)}</div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                {((item.value / totalPortfolioValue) * 100).toFixed(1)}%
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="text-gray-500 dark:text-gray-400 text-center w-full py-10">
                            {t('monthly.no_data')}
                        </div>
                    )}
                </div>
            </div>

            {/* Assets List Header & Controls */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">{t('assets.portfolio_title')}</h2>
                <div className="flex gap-2">
                     <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex overflow-hidden">
                        <button 
                            onClick={() => setViewMode('grid')}
                            className={`p-2 ${viewMode === 'grid' ? 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                            title={t('common.view_grid')}
                        >
                            <GridIcon className="w-5 h-5" />
                        </button>
                        <button 
                            onClick={() => setViewMode('table')}
                            className={`p-2 ${viewMode === 'table' ? 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                            title={t('common.view_list')}
                        >
                            <ListBulletIcon className="w-5 h-5" />
                        </button>
                     </div>
                    <button onClick={() => setIsAdding(!isAdding)} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition shadow flex items-center gap-2">
                        <span className="text-xl font-light">+</span> {t('assets.add_new_asset')}
                    </button>
                </div>
            </div>

            {isAdding && (
                <form onSubmit={handleAddSubmit} className="bg-gray-100 dark:bg-gray-700 p-6 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 shadow-inner border border-gray-200 dark:border-gray-600">
                    <div className="md:col-span-3 mb-2">
                        <h4 className="font-bold text-gray-700 dark:text-gray-300">{t('assets.new_asset_data')}</h4>
                    </div>
                    <select className="p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" value={newAsset.type} onChange={e => setNewAsset({...newAsset, type: e.target.value as any})}>
                        <option value="gold">{t('assets.types.gold')}</option>
                        <option value="foreign_currency">{t('assets.types.foreign_currency')}</option>
                        <option value="stock">{t('assets.types.stock')}</option>
                        <option value="local_currency">{t('assets.types.local_currency')}</option>
                    </select>
                    
                    <div className="flex flex-col gap-1">
                        <input type="text" placeholder={t('assets.name_placeholder')} className="p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" value={newAsset.name || ''} onChange={e => setNewAsset({...newAsset, name: e.target.value})} required />
                        {newAsset.type === 'stock' && (
                            <div className="flex flex-col gap-1">
                                <div className="flex gap-2 items-center">
                                    <input 
                                        type="text" 
                                        placeholder={t('assets.ticker_placeholder')}
                                        className="flex-1 p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white text-sm" 
                                        value={newAsset.ticker || ''} 
                                        onChange={e => setNewAsset({...newAsset, ticker: e.target.value})}
                                        onBlur={handleCheckTicker}
                                    />
                                    <button 
                                        type="button" 
                                        onClick={handleCheckTicker}
                                        disabled={isLoading}
                                        className="px-3 py-2 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800 text-xs font-bold transition"
                                    >
                                        {isLoading ? '...' : t('assets.check_ticker')}
                                    </button>
                                </div>
                                {previewData && (
                                    <div className="text-xs bg-green-50 dark:bg-green-900/20 p-2 rounded border border-green-100 dark:border-green-800/30">
                                        <div className="font-bold text-green-800 dark:text-green-300">{previewData.name} ({previewData.symbol})</div>
                                        <div className="flex flex-col gap-1 mt-1 text-green-700 dark:text-green-400">
                                            <div className="flex gap-2 justify-between">
                                                <span>{t('assets.current_price')}: {previewData.price} {previewData.currency}</span>
                                                <span className="text-[10px] bg-gray-200 dark:bg-gray-700 px-1 rounded">{previewData.source || 'Web'}</span>
                                            </div>
                                            <span className="text-[10px] opacity-80">* {t('assets.source')}: {previewData.source || 'Mubasher'}</span>
                                        </div>
                                    </div>
                                )}
                                {previewError && <p className="text-xs text-red-600 dark:text-red-400 font-bold px-1">{previewError}</p>}
                                <p className="text-xs text-gray-400 mt-1">{t('assets.supports_ticker')}</p>
                            </div>
                        )}
                    </div>
                    
                    <input type="number" placeholder={t('assets.quantity_amount')} className="p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" value={newAsset.amount || ''} onChange={e => setNewAsset({...newAsset, amount: Number(e.target.value)})} required />
                    
                    {newAsset.type !== 'local_currency' && (
                        <input type="number" placeholder={t('assets.buy_price_unit')} className="p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" value={newAsset.purchasePriceUnit || ''} onChange={e => setNewAsset({...newAsset, purchasePriceUnit: Number(e.target.value)})} required />
                    )}

                    <div>
                        <label className="block text-xs text-gray-500 mb-1 px-1">
                            {newAsset.type === 'local_currency' ? t('assets.deposit_date') : t('assets.buy_date')}
                        </label>
                        <input type="date" className="w-full p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" value={newAsset.purchaseDate} onChange={e => setNewAsset({...newAsset, purchaseDate: e.target.value})} required />
                    </div>

                    <input type="text" placeholder={t('assets.details_placeholder')} className="p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" value={newAsset.details || ''} onChange={e => setNewAsset({...newAsset, details: e.target.value})} />
                    
                    {newAsset.type === 'local_currency' && (
                        <>
                            <div className="md:col-span-1">
                                <label className="block text-xs text-gray-500 mb-1 px-1">{t('assets.interest_type')}</label>
                                <select 
                                    className="w-full p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" 
                                    value={newAsset.interestType || 'simple'} 
                                    onChange={e => setNewAsset({...newAsset, interestType: e.target.value as any})}
                                >
                                    <option value="simple">{t('assets.simple')}</option>
                                    <option value="compound">{t('assets.compound')}</option>
                                </select>
                            </div>
                            <div className="md:col-span-1">
                                <label className="block text-xs text-gray-500 mb-1 px-1">{t('assets.interest_freq')}</label>
                                <select 
                                    className="w-full p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" 
                                    value={newAsset.interestFrequency} 
                                    onChange={e => setNewAsset({...newAsset, interestFrequency: e.target.value as any})}
                                >
                                    <option value="daily">{t('assets.daily')}</option>
                                    <option value="monthly">{t('assets.monthly')}</option>
                                    <option value="yearly">{t('assets.yearly')}</option>
                                </select>
                            </div>
                            <div className="md:col-span-1">
                                <label className="block text-xs text-gray-500 mb-1 px-1">{t('assets.annual_rate')}</label>
                                <input 
                                    type="number" 
                                    placeholder="%" 
                                    className="w-full p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" 
                                    value={newAsset.annualInterestRate || ''} 
                                    onChange={e => setNewAsset({...newAsset, annualInterestRate: Number(e.target.value)})} 
                                />
                            </div>
                        </>
                    )}

                    <div className="md:col-span-3 flex gap-3 mt-2">
                         <button type="submit" className="flex-1 bg-teal-600 text-white px-4 py-2 rounded font-bold shadow hover:bg-teal-700 transition">{t('assets.save_asset')}</button>
                         <button type="button" onClick={() => { setIsAdding(false); setPreviewData(null); setPreviewError(null); }} className="px-4 py-2 rounded border border-gray-300 dark:border-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 dark:text-white transition">{t('common.cancel')}</button>
                    </div>
                </form>
            )}

            {/* Assets Display (Grid or Table) */}
            {viewMode === 'grid' ? (
                // GRID VIEW
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {assets.map(asset => {
                        const currentVal = calculateCurrentValue(asset);
                        const totalCost = asset.amount * asset.purchasePriceUnit;
                        const profit = currentVal - totalCost;
                        const profitPercent = totalCost > 0 ? (profit / totalCost) * 100 : 0;
                        const isProfitable = profit >= 0;
                        const currentUnitPrice = asset.amount > 0 ? currentVal / asset.amount : 0;
                        const assetSource = asset.type === 'stock' ? (stockPrices[asset.ticker || asset.name]?.source || 'Manual') : 'Market';

                        return (
                            <div key={asset.id} className={`bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg border-t-4 border-teal-500 relative group flex flex-col transition-all hover:-translate-y-1 hover:shadow-xl`}>
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <span className={`text-xs font-bold uppercase px-2 py-1 rounded ${
                                            asset.type === 'gold' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300' :
                                            asset.type === 'stock' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300' :
                                            asset.type === 'foreign_currency' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' :
                                            'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                        }`}>
                                            {t(`assets.types.${asset.type}`)}
                                        </span>
                                        <h3 className="text-xl font-bold mt-2 text-gray-800 dark:text-white break-words" title={asset.name}>{asset.name}</h3>
                                        {asset.type === 'stock' && (
                                            asset.ticker ? (
                                                <span className="text-xs font-mono bg-gray-100 dark:bg-gray-700 px-1 rounded text-gray-600 dark:text-gray-300">{asset.ticker}</span>
                                            ) : (
                                                <button onClick={() => setEditingAsset(asset)} className="text-xs text-teal-600 hover:text-teal-700 dark:text-teal-400 hover:underline mt-1 flex items-center gap-1">
                                                    <span className="text-lg leading-none">+</span> {t('assets.ticker_placeholder')}
                                                </button>
                                            )
                                        )}
                                        <p className="text-sm text-gray-500 dark:text-gray-400 break-words">{asset.details}</p>
                                    </div>
                                    <div className="text-left rtl:text-left ltr:text-right shrink-0 ml-2 rtl:ml-2 rtl:mr-0 ltr:mr-2 ltr:ml-0">
                                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatNumber(asset.amount)}</p>
                                        <span className="text-xs text-gray-400 block text-left rtl:text-left ltr:text-right">
                                            {asset.type === 'local_currency' ? t('common.amount') : t('common.unit')}
                                        </span>
                                    </div>
                                </div>
                                
                                <div className="space-y-3 text-sm bg-gray-50 dark:bg-gray-700/40 p-4 rounded-lg flex-grow mb-4 border border-gray-100 dark:border-gray-600">
                                    {asset.type !== 'local_currency' && (
                                        <>
                                            <div className="flex justify-between text-gray-600 dark:text-gray-300">
                                                <span>{t('assets.buy_price')}</span>
                                                <span>{formatNumber(asset.purchasePriceUnit)}</span>
                                            </div>
                                            <div className="flex justify-between text-gray-600 dark:text-gray-300">
                                                <span>{t('assets.current_price')}</span>
                                                <span className="font-bold">{formatNumber(currentUnitPrice)}</span>
                                            </div>
                                            {asset.type === 'stock' && (
                                                <div className="flex justify-between text-xs text-gray-400">
                                                    <span>{t('assets.source')}</span>
                                                    <span>{assetSource}</span>
                                                </div>
                                            )}
                                            <div className="h-px bg-gray-200 dark:bg-gray-600 my-2"></div>
                                        </>
                                    )}
                                    <div className="flex justify-between font-bold text-gray-800 dark:text-white text-base">
                                        <span>{t('assets.current_value')}</span>
                                        <span>{formatNumber(currentVal)}</span>
                                    </div>
                                    
                                    <div className={`flex items-center justify-between p-2 rounded-lg mt-2 ${isProfitable ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'}`}>
                                        <div className="flex items-center gap-1">
                                            {isProfitable ? <TrendingUpIcon className="w-5 h-5" /> : <TrendingDownIcon className="w-5 h-5" />}
                                            <span className="font-bold">{isProfitable ? t('assets.profit') : t('assets.loss')}</span>
                                        </div>
                                        <div className="text-left rtl:text-left ltr:text-right leading-tight">
                                            <span className="block font-bold">{formatNumber(Math.abs(profit))}</span>
                                            <span className="text-xs font-semibold opacity-80 ltr" dir="ltr">
                                                {profitPercent > 0 ? '+' : ''}{profitPercent.toFixed(2)}%
                                            </span>
                                        </div>
                                    </div>

                                    {asset.type === 'stock' && asset.ticker && (
                                        <div className="mt-2 flex flex-col gap-2">
                                            <div className="mb-2"><TradingViewWidget symbol={asset.ticker} mode="quote" /></div>
                                            <button onClick={() => toggleChart(asset.id)} className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-900/50">
                                                <ChartBarIcon className="w-4 h-4" />{t('assets.open_chart')}
                                            </button>
                                        </div>
                                    )}
                                    
                                     {asset.type === 'local_currency' && asset.annualInterestRate && (
                                        <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg mt-2 text-blue-800 dark:text-blue-300 text-xs">
                                            <div className="flex justify-between mb-1">
                                                <span>{t('assets.annual_rate')}:</span>
                                                <span className="font-bold">{asset.annualInterestRate}% ({asset.interestType === 'compound' ? t('assets.compound') : t('assets.simple')})</span>
                                            </div>
                                            <div className="flex justify-between mt-1 pt-1 border-t border-blue-100 dark:border-blue-800">
                                                <span>{t('assets.profit')}:</span>
                                                <span className="font-bold">+{formatNumber(profit)}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-gray-700 mt-auto">
                                    <button onClick={() => setSellingAsset(asset)} className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 shadow text-sm font-medium transition">{t('assets.sell_transfer')}</button>
                                    <button onClick={() => setEditingAsset(asset)} className="px-3 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600 text-sm font-medium transition">{t('common.edit')}</button>
                                    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteAsset(asset.id); }} className="px-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded hover:bg-red-100 dark:hover:bg-red-900/40 font-bold text-sm border border-red-100 dark:border-red-800/50 z-10 cursor-pointer transition">
                                        {t('common.delete')}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                // TABLE VIEW (Enhanced with Details)
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden border border-gray-100 dark:border-gray-700">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
                            <thead className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 uppercase font-bold text-xs">
                                <tr>
                                    <th className="px-4 py-3">{t('assets.type')}</th>
                                    <th className="px-4 py-3">{t('assets.name_placeholder')}</th>
                                    <th className="px-4 py-3">{t('assets.quantity_amount')}</th>
                                    <th className="px-4 py-3">{t('assets.buy_price_unit')}</th>
                                    <th className="px-4 py-3">{t('assets.current_price')}</th>
                                    <th className="px-4 py-3">{t('assets.current_value')}</th>
                                    <th className="px-4 py-3">{t('assets.profit')}</th>
                                    <th className="px-4 py-3">{t('common.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                {assets.map(asset => {
                                    const currentVal = calculateCurrentValue(asset);
                                    const totalCost = asset.amount * asset.purchasePriceUnit;
                                    const profit = currentVal - totalCost;
                                    const isProfitable = profit >= 0;
                                    const currentUnitPrice = asset.amount > 0 ? currentVal / asset.amount : 0;
                                    
                                    return (
                                        <tr key={asset.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                            <td className="px-4 py-3">
                                                <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded whitespace-nowrap ${
                                                    asset.type === 'gold' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300' :
                                                    asset.type === 'stock' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300' :
                                                    asset.type === 'foreign_currency' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' :
                                                    'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                                }`}>
                                                    {t(`assets.types.${asset.type}`)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-gray-800 dark:text-gray-200">
                                                {asset.name}
                                                {asset.ticker && <span className="block text-xs text-gray-400 font-mono">Ticker: {asset.ticker}</span>}
                                                {asset.annualInterestRate && <span className="block text-xs text-blue-500 font-mono">Rate: {asset.annualInterestRate}% ({t(`assets.${asset.interestFrequency}`)})</span>}
                                            </td>
                                            <td className="px-4 py-3">{formatNumber(asset.amount)}</td>
                                            <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatNumber(asset.purchasePriceUnit)}</td>
                                            <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatNumber(currentUnitPrice)}</td>
                                            <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">{formatNumber(currentVal)}</td>
                                            <td className={`px-4 py-3 font-bold ${isProfitable ? 'text-green-600' : 'text-red-600'}`}>
                                                {formatNumber(profit)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex gap-2">
                                                    <button onClick={() => setSellingAsset(asset)} className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-semibold text-xs border border-blue-200 dark:border-blue-800 px-2 py-1 rounded bg-blue-50 dark:bg-blue-900/20">{t('assets.sell')}</button>
                                                    <button onClick={() => setEditingAsset(asset)} className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-300 font-semibold text-xs border border-gray-200 dark:border-gray-600 px-2 py-1 rounded bg-gray-50 dark:bg-gray-700/50">{t('common.edit')}</button>
                                                    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteAsset(asset.id); }} className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 font-semibold text-xs border border-red-200 dark:border-red-800 px-2 py-1 rounded bg-red-50 dark:bg-red-900/20">{t('common.delete')}</button>
                                                    {asset.type === 'stock' && asset.ticker && (
                                                         <button onClick={() => toggleChart(asset.id)} className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 font-semibold text-xs border border-indigo-200 dark:border-indigo-800 px-2 py-1 rounded bg-indigo-50 dark:bg-indigo-900/20" title={t('assets.open_chart')}><ChartBarIcon className="w-4 h-4"/></button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {editingAsset && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl w-full max-w-md shadow-2xl border border-gray-200 dark:border-gray-700">
                        <h3 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-100">{t('common.edit')}</h3>
                        <form onSubmit={handleUpdateSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('assets.name_placeholder')}</label>
                                <input type="text" value={editingAsset.name} onChange={e => setEditingAsset({...editingAsset,name: e.target.value})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            </div>
                            {editingAsset.type === 'stock' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('assets.ticker_placeholder')}</label>
                                    <input type="text" value={editingAsset.ticker || ''} onChange={e => setEditingAsset({...editingAsset, ticker: e.target.value.toUpperCase()})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="COMI, ESRS" />
                                </div>
                            )}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('assets.quantity_amount')}</label>
                                <input type="number" value={editingAsset.amount} onChange={e => setEditingAsset({...editingAsset, amount: Number(e.target.value)})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            </div>
                            
                            {editingAsset.type !== 'local_currency' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('assets.buy_price_unit')}</label>
                                    <input type="number" value={editingAsset.purchasePriceUnit} onChange={e => setEditingAsset({...editingAsset, purchasePriceUnit: Number(e.target.value)})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                                </div>
                            )}

                             <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    {editingAsset.type === 'local_currency' ? t('assets.deposit_date') : t('assets.buy_date')}
                                </label>
                                <input type="date" value={editingAsset.purchaseDate} onChange={e => setEditingAsset({...editingAsset, purchaseDate: e.target.value})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('assets.details_placeholder')}</label>
                                <input type="text" value={editingAsset.details || ''} onChange={e => setEditingAsset({...editingAsset, details: e.target.value})} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                            </div>
                            {editingAsset.type === 'local_currency' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('assets.interest_type')}</label>
                                        <select 
                                            className="w-full p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" 
                                            value={editingAsset.interestType || 'simple'} 
                                            onChange={e => setEditingAsset({...editingAsset, interestType: e.target.value as any})}
                                        >
                                            <option value="simple">{t('assets.simple')}</option>
                                            <option value="compound">{t('assets.compound')}</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('assets.interest_freq')}</label>
                                        <select 
                                            className="w-full p-2 rounded border border-gray-300 dark:bg-gray-600 dark:border-gray-500 dark:text-white" 
                                            value={editingAsset.interestFrequency || 'yearly'} 
                                            onChange={e => setEditingAsset({...editingAsset, interestFrequency: e.target.value as any})}
                                        >
                                            <option value="daily">{t('assets.daily')}</option>
                                            <option value="monthly">{t('assets.monthly')}</option>
                                            <option value="yearly">{t('assets.yearly')}</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('assets.annual_rate')}</label>
                                        <input 
                                            type="number" 
                                            value={editingAsset.annualInterestRate || ''} 
                                            onChange={e => setEditingAsset({...editingAsset, annualInterestRate: Number(e.target.value)})} 
                                            className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 bg-green-50 dark:bg-green-900/10 dark:text-white" 
                                            placeholder="0"
                                        />
                                    </div>
                                </>
                            )}
                            <div className="flex gap-3 pt-2">
                                <button type="submit" className="flex-1 bg-teal-600 text-white py-2 rounded font-bold hover:bg-teal-700 transition">{t('common.save')}</button>
                                <button type="button" onClick={() => setEditingAsset(null)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 py-2 rounded font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition">{t('common.cancel')}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

             {/* Sell Modal */}
             {sellingAsset && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl w-full max-w-md shadow-2xl border border-gray-200 dark:border-gray-700">
                        <h3 className="text-xl font-bold mb-2 text-gray-800 dark:text-gray-100">{t('assets.sell_transfer')}</h3>
                        <p className="text-gray-500 dark:text-gray-400 mb-4 text-sm"><span className="font-bold">{sellingAsset.name}</span></p>
                        
                        <form onSubmit={handleSellSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold mb-1 text-gray-700 dark:text-gray-300">{t('assets.quantity_amount')}</label>
                                <input type="number" value={sellAmount} onChange={e => setSellAmount(e.target.value)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 focus:ring-teal-500 dark:text-white" placeholder="0" required max={sellingAsset.amount} />
                            </div>
                            <div className="flex gap-3">
                                <div className="flex-1">
                                     <label className="block text-xs font-bold mb-1 text-gray-700 dark:text-gray-300">{t('assets.buy_price_unit')}</label>
                                     <input 
                                        type="number" 
                                        value={sellPrice} 
                                        onChange={e => {
                                            setSellPrice(e.target.value);
                                            if(sellAmount && e.target.value) setSellTotal((Number(sellAmount) * Number(e.target.value)).toString());
                                        }} 
                                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 focus:ring-teal-500 dark:text-white" 
                                        placeholder="0" 
                                     />
                                </div>
                                <div className="flex-1">
                                    <label className="block text-xs font-bold mb-1 text-gray-700 dark:text-gray-300">{t('common.total')}</label>
                                    <input 
                                        type="number" 
                                        value={sellTotal} 
                                        onChange={e => {
                                            setSellTotal(e.target.value);
                                            if(sellAmount && e.target.value) setSellPrice((Number(e.target.value) / Number(sellAmount)).toString());
                                        }}
                                        className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 focus:ring-teal-500 dark:text-white" 
                                        placeholder="0" 
                                     />
                                </div>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="submit" className="flex-1 bg-blue-600 text-white py-2 rounded font-bold hover:bg-blue-700 transition shadow-md">{t('common.confirm')}</button>
                                <button type="button" onClick={() => setSellingAsset(null)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 py-2 rounded font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition">{t('common.cancel')}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Transaction History */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mt-8 border border-gray-100 dark:border-gray-700">
                <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">{t('assets.transaction_history')}</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300 uppercase text-xs font-semibold">
                            <tr>
                                <th className="p-3 rounded-r-lg rtl:rounded-r-lg rtl:rounded-l-none ltr:rounded-l-lg ltr:rounded-r-none">{t('common.date')}</th>
                                <th className="p-3">{t('assets.name_placeholder')}</th>
                                <th className="p-3">{t('assets.operation')}</th>
                                <th className="p-3">{t('common.amount')}</th>
                                <th className="p-3">{t('common.unit')}</th>
                                <th className="p-3">{t('common.total')}</th>
                                <th className="p-3 rounded-l-lg rtl:rounded-l-lg rtl:rounded-r-none ltr:rounded-r-lg ltr:rounded-l-none">{t('common.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-800 dark:text-gray-200">
                            {transactionsHistory.map(tx => (
                                <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                    <td className="p-3 font-medium">{tx.date}</td>
                                    <td className="p-3">{tx.assetName}</td>
                                    <td className={`p-3 font-bold ${tx.type === 'buy' ? 'text-green-600' : tx.type === 'interest' ? 'text-blue-600' : 'text-red-600'}`}>
                                        {t(`assets.${tx.type}`)}
                                    </td>
                                    <td className="p-3">{formatNumber(tx.amount)}</td>
                                    <td className="p-3">{formatNumber(tx.priceUnit)}</td>
                                    <td className="p-3 font-semibold">{formatNumber(tx.totalValue)}</td>
                                    <td className="p-3">
                                         <button 
                                            type="button"
                                            onClick={(e) => { 
                                                e.preventDefault();
                                                e.stopPropagation(); 
                                                onDeleteTransactionHistory(tx.id); 
                                            }}
                                            className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-1 rounded transition-all z-10 cursor-pointer"
                                        >
                                            {t('common.delete')}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {transactionsHistory.length === 0 && (
                                <tr><td colSpan={7} className="p-8 text-center text-gray-500 dark:text-gray-400">{t('transactions.no_transactions')}</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Full Screen Chart Modal */}
            {expandedChartAssetId && (() => {
                const chartAsset = assets.find(a => a.id === expandedChartAssetId);
                if (!chartAsset || !chartAsset.ticker) return null;
                
                return (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                        <div className="bg-white dark:bg-gray-900 w-full h-full md:w-[95%] md:h-[90%] rounded-xl shadow-2xl relative flex flex-col overflow-hidden border border-gray-200 dark:border-gray-700">
                            {/* Header */}
                            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
                                        <ChartBarIcon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                                            {chartAsset.name}
                                            <span className="text-sm font-mono bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded text-gray-600 dark:text-gray-300">
                                                {chartAsset.ticker}
                                            </span>
                                        </h3>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{t('assets.open_chart')}</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => setExpandedChartAssetId(null)}
                                    className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors group"
                                    title={t('common.close')}
                                >
                                    <XMarkIcon className="w-8 h-8 text-gray-500 dark:text-gray-400 group-hover:text-red-500 transition-colors" />
                                </button>
                            </div>
                            
                            {/* Chart Container */}
                            <div className="flex-1 w-full relative bg-gray-100 dark:bg-gray-900">
                                <TradingViewWidget 
                                    symbol={chartAsset.ticker} 
                                    mode="chart" 
                                    className="w-full h-full"
                                />
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};
