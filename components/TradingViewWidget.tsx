import React, { useEffect, useRef, memo } from 'react';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface TradingViewWidgetProps {
  symbol: string;
  mode?: 'quote' | 'chart'; // 'quote' for single price, 'chart' for mini chart/overview
  className?: string;
}

const TradingViewWidget: React.FC<TradingViewWidgetProps> = ({ symbol, mode = 'quote', className = '' }) => {
  const container = useRef<HTMLDivElement>(null);
  const { language } = useLanguage();

  useEffect(() => {
    // Function to mount the widget
    const mountWidget = () => {
      if (!container.current) return;

      // Clear existing widget
      container.current.innerHTML = '';

      // Detect current theme from HTML class
      const isDark = document.documentElement.classList.contains('dark');
      // Set locale based on app language
      const locale = language === 'ar' ? 'ar_AE' : 'en';

      const script = document.createElement("script");
      script.async = true;
      script.type = "text/javascript";

      // Intelligent Symbol Handling
      let widgetSymbol = symbol.trim();
      // Remove any existing prefixes to clean up, then append correct one if needed
      // Note: The widget often handles raw tickers well, but for specific exchanges like EGX, prefix helps.
      if (!widgetSymbol.includes(':')) {
          widgetSymbol = `EGX:${widgetSymbol}`;
      }

      if (mode === 'chart') {
          // --- CHART MODE (Detailed Symbol Overview) ---
          script.src = "https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js";
          script.innerHTML = JSON.stringify({
              "symbols": [
                [
                  symbol, // Label displayed on chart
                  widgetSymbol // Actual ticker
                ]
              ],
              "chartOnly": false,
              "width": "100%",
              "height": "100%",
              "locale": locale,
              "colorTheme": isDark ? "dark" : "light",
              "autosize": true,
              "showVolume": true,
              "hideDateRanges": false,
              "scalePosition": "right",
              "scaleMode": "Normal",
              "fontFamily": "Cairo, sans-serif",
              "fontSize": "12",
              "noTimeScale": false,
              "valuesTracking": "1",
              "changeMode": "price-and-percent",
              "chartType": "area", // Area is clearer for general overview, implies line
              "maLineColor": "#2962FF",
              "maLineWidth": 1,
              "maLength": 9,
              "lineWidth": 2,
              "lineType": 0,
              "dateRanges": [
                "1d|1",
                "1m|30",
                "3m|60",
                "12m|1D",
                "60m|1W",
                "all|1M"
              ],
              "dateFormat": "yyyy-MM-dd"
          });
      } else {
          // --- QUOTE MODE (Single Ticker) ---
          script.src = "https://s3.tradingview.com/external-embedding/embed-widget-single-quote.js";
          script.innerHTML = JSON.stringify({
              "symbol": widgetSymbol,
              "width": "100%",
              "colorTheme": isDark ? "dark" : "light",
              "isTransparent": true,
              "locale": locale,
              "largeChartUrl": ""
          });
      }

      container.current.appendChild(script);
    };

    mountWidget();

    // Observer to handle Theme Changes dynamically
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
           mountWidget();
        }
      });
    });

    observer.observe(document.documentElement, { attributes: true });

    return () => {
      observer.disconnect();
      if (container.current) container.current.innerHTML = '';
    };
  }, [symbol, mode, language]);

  // Use 100% height for chart mode to fill the container defined by className
  // For quote mode, let it be auto
  const defaultStyle = mode === 'chart' ? { height: '100%' } : {};

  return (
    <div 
        className={`tradingview-widget-container border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden transition-colors duration-300 ${mode === 'chart' ? 'bg-white dark:bg-gray-800 shadow-sm' : ''} ${className}`} 
        ref={container}
        style={defaultStyle}
    >
      <div className="tradingview-widget-container__widget" style={{ height: '100%', width: '100%' }}></div>
    </div>
  );
};

export default memo(TradingViewWidget);
