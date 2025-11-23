import React, { useMemo, useRef, useEffect, useState } from 'react';
import type { Transaction } from '../types.ts';
import { EditableCell } from './EditableCell.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';
import { MONTHS_AR, MONTHS_EN } from '../constants.ts';

interface DailyViewProps {
  selectedDate: Date;
  transactions: Transaction[];
  onTransactionChange: (date: string, category: string, amount: number) => void;
  outflowCategories: string[];
  inflowCategories: string[];
}

const getDaysInMonth = (year: number, month: number) => {
  return new Date(year, month + 1, 0).getDate();
};

const calculatePeriodTotal = (data: number[], start: number, end: number) => {
    return data.slice(start, end).reduce((sum, value) => sum + value, 0);
};

const ARABIC_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const ENGLISH_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DailyView: React.FC<DailyViewProps> = ({ selectedDate, transactions, onTransactionChange, outflowCategories, inflowCategories }) => {
  const { t, locale, language } = useLanguage();
  const year = selectedDate.getFullYear();
  const month = selectedDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const MONTHS = language === 'ar' ? MONTHS_AR : MONTHS_EN;
  const DAYS = language === 'ar' ? ARABIC_DAYS : ENGLISH_DAYS;

  const formatNumber = (num: number) => {
    if (num === 0) return "-";
    return new Intl.NumberFormat(locale, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(num);
  };

  // --- Mobile Specific State ---
  const [mobileDay, setMobileDay] = useState(new Date().getDate());
  
  // Adjust mobileDay if it exceeds current month days
  useEffect(() => {
      if (mobileDay > daysInMonth) setMobileDay(daysInMonth);
      const today = new Date();
      if (year === today.getFullYear() && month === today.getMonth()) {
          setMobileDay(today.getDate());
      } else {
          setMobileDay(1);
      }
  }, [year, month, daysInMonth]);

  // --- Table Scroll Sync Refs ---
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const topScrollbarRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [tableWidth, setTableWidth] = useState(0);

  useEffect(() => {
    const tableEl = tableRef.current;
    if (tableEl) {
        const resizeObserver = new ResizeObserver(entries => {
            for (let entry of entries) {
                setTableWidth(entry.contentRect.width);
            }
        });
        resizeObserver.observe(tableEl);
        return () => { if (tableEl) resizeObserver.unobserve(tableEl); };
    }
  }, []);
  
  useEffect(() => {
      const topScroll = topScrollbarRef.current;
      const mainScroll = tableContainerRef.current;
      if (!topScroll || !mainScroll) return;
      let ignoreScroll = false;
      const handleTopScroll = () => {
          if (ignoreScroll) { ignoreScroll = false; return; }
          ignoreScroll = true;
          mainScroll.scrollLeft = topScroll.scrollLeft;
      };
      const handleMainScroll = () => {
          if (ignoreScroll) { ignoreScroll = false; return; }
          ignoreScroll = true;
          topScroll.scrollLeft = mainScroll.scrollLeft;
      };
      topScroll.addEventListener('scroll', handleTopScroll);
      mainScroll.addEventListener('scroll', handleMainScroll);
      return () => {
          topScroll.removeEventListener('scroll', handleTopScroll);
          mainScroll.removeEventListener('scroll', handleMainScroll);
      };
  }, []);

  const transactionsMap = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach(t => {
      const key = `${t.date}-${t.category}`;
      const currentAmount = map.get(key) || 0;
      map.set(key, currentAmount + t.amount);
    });
    return map;
  }, [transactions]);

  const getTransactionValue = (day: number, category: string) => {
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return transactionsMap.get(`${date}-${category}`) || 0;
  };
  
  const calculateDailyTotals = (day: number, categories: string[]) => {
      return categories.reduce((sum, category) => sum + getTransactionValue(day, category), 0);
  };
  
  const dailyInflows = days.map(day => calculateDailyTotals(day, inflowCategories));
  const dailyOutflows = days.map(day => calculateDailyTotals(day, outflowCategories));
  const dailyNetFlow = days.map((_, index) => dailyInflows[index] - dailyOutflows[index]);
  
  const cumulativeBalance = days.reduce<number[]>((acc, _, index) => {
      const prevBalance = index > 0 ? acc[index - 1] : 0;
      acc.push(prevBalance + dailyNetFlow[index]);
      return acc;
  }, []);

  const dailyAverages = useMemo(() => {
    const categoryTotals: { [key: string]: number } = {};
    outflowCategories.forEach(cat => {
        categoryTotals[cat] = 0;
    });
    transactions.forEach(t => {
        if (outflowCategories.includes(t.category)) {
            categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
        }
    });
    const averages: { [key: string]: number } = {};
    let totalSpent = 0;
    outflowCategories.forEach(cat => {
        const total = categoryTotals[cat] || 0;
        averages[cat] = total / daysInMonth;
        totalSpent += total;
    });
    const overallAverage = totalSpent / daysInMonth;
    return { individual: averages, overall: overallAverage };
  }, [transactions, outflowCategories, daysInMonth]);

  // --- Render Functions for Desktop ---
  const renderSection = (title: string, categories: string[]) => (
    <>
      <tr className="bg-teal-100 dark:bg-teal-900/50 sticky top-16 z-[2]">
        <th className="font-bold text-right rtl:text-right ltr:text-left p-2 whitespace-nowrap sticky right-0 rtl:right-0 ltr:left-0 bg-teal-100 dark:bg-teal-900/50 z-[3]">{title}</th>
        <td colSpan={days.length + 3} className="p-0"></td>
      </tr>
      {categories.map(category => (
        <tr key={category} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800/50">
          <td className="text-right rtl:text-right ltr:text-left p-2 pr-4 rtl:pr-4 ltr:pl-4 sticky right-0 rtl:right-0 ltr:left-0 bg-white dark:bg-gray-800 whitespace-nowrap z-[3]">{category}</td>
          {days.map(day => {
             const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
             return (
              <td key={day} className="p-0 text-center text-sm">
                <EditableCell
                  value={getTransactionValue(day, category)}
                  onSave={(newValue) => onTransactionChange(dateStr, category, newValue)}
                />
              </td>
            )
          })}
          <td className="p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500">{formatNumber(calculatePeriodTotal(days.map(d => getTransactionValue(d, category)), 0, 10))}</td>
          <td className="p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500">{formatNumber(calculatePeriodTotal(days.map(d => getTransactionValue(d, category)), 10, 20))}</td>
          <td className="p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500">{formatNumber(calculatePeriodTotal(days.map(d => getTransactionValue(d, category)), 20, daysInMonth))}</td>
        </tr>
      ))}
    </>
  );

  const renderTotalsRow = (title: string, data: number[], isBold: boolean = false, isNegativeRed: boolean = false) => (
     <tr className={`
      ${isBold ? 'bg-blue-100 dark:bg-blue-900/50 font-bold' : 'bg-gray-100 dark:bg-gray-800'}
      border-b border-gray-200 dark:border-gray-700`}>
        <td className={`text-right rtl:text-right ltr:text-left p-2 pr-4 rtl:pr-4 ltr:pl-4 sticky right-0 rtl:right-0 ltr:left-0 whitespace-nowrap z-[3] ${isBold ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-gray-100 dark:bg-gray-800'}`}>{title}</td>
        {data.map((value, index) => (
          <td key={index} className={`p-2 text-center text-sm ${isNegativeRed && value < 0 ? 'text-red-500' : ''}`}>
              {formatNumber(value)}
          </td>
        ))}
        <td className={`p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500 ${isNegativeRed && calculatePeriodTotal(data, 0, 10) < 0 ? 'text-red-500' : ''}`}>{formatNumber(calculatePeriodTotal(data, 0, 10))}</td>
        <td className={`p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500 ${isNegativeRed && calculatePeriodTotal(data, 10, 20) < 0 ? 'text-red-500' : ''}`}>{formatNumber(calculatePeriodTotal(data, 10, 20))}</td>
        <td className={`p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500 ${isNegativeRed && calculatePeriodTotal(data, 20, daysInMonth) < 0 ? 'text-red-500' : ''}`}>{formatNumber(calculatePeriodTotal(data, 20, daysInMonth))}</td>
     </tr>
  );

  // --- Mobile View Logic ---
  const handleMobileDayChange = (increment: number) => {
      let newDay = mobileDay + increment;
      if (newDay < 1) newDay = 1;
      if (newDay > daysInMonth) newDay = daysInMonth;
      setMobileDay(newDay);
  };

  const MobileCategoryInput: React.FC<{ category: string }> = ({ category }) => {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(mobileDay).padStart(2, '0')}`;
      const val = getTransactionValue(mobileDay, category);
      
      return (
          <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700 mb-2">
              <span className="font-semibold text-gray-700 dark:text-gray-300">{category}</span>
              <div className="w-32 h-10 bg-gray-50 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600">
                  <EditableCell 
                    value={val} 
                    onSave={(v) => onTransactionChange(dateStr, category, v)} 
                  />
              </div>
          </div>
      );
  };
  
  // --- Main Render ---
  return (
    <>
        {/* --- MOBILE VIEW (Day by Day) --- */}
        <div className="md:hidden">
            {/* Date Navigator */}
            <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-4 rounded-lg shadow mb-4">
                <button 
                    onClick={() => handleMobileDayChange(-1)}
                    disabled={mobileDay === 1}
                    className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-30"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 rtl:rotate-0 ltr:rotate-180"><path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>
                </button>
                
                <div className="text-center">
                    <h2 className="text-lg font-bold text-teal-600 dark:text-teal-400">
                        {mobileDay} {MONTHS[month]}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {DAYS[new Date(year, month, mobileDay).getDay()]} {year}
                    </p>
                </div>

                <button 
                    onClick={() => handleMobileDayChange(1)}
                    disabled={mobileDay === daysInMonth}
                    className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-30"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 rtl:rotate-0 ltr:rotate-180"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" /></svg>
                </button>
            </div>

            {/* Daily Summary Card */}
            <div className="grid grid-cols-3 gap-2 mb-6">
                <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-lg text-center border border-green-200 dark:border-green-800">
                    <span className="text-xs text-green-700 dark:text-green-400 block mb-1">{t('daily.income')}</span>
                    <span className="font-bold text-green-800 dark:text-green-300 text-sm sm:text-base">{formatNumber(dailyInflows[mobileDay-1])}</span>
                </div>
                <div className="bg-red-100 dark:bg-red-900/30 p-3 rounded-lg text-center border border-red-200 dark:border-red-800">
                    <span className="text-xs text-red-700 dark:text-red-400 block mb-1">{t('daily.expense')}</span>
                    <span className="font-bold text-red-800 dark:text-red-300 text-sm sm:text-base">{formatNumber(dailyOutflows[mobileDay-1])}</span>
                </div>
                <div className={`p-3 rounded-lg text-center border ${dailyNetFlow[mobileDay-1] >= 0 ? 'bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800' : 'bg-orange-100 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800'}`}>
                    <span className={`text-xs block mb-1 ${dailyNetFlow[mobileDay-1] >= 0 ? 'text-blue-700 dark:text-blue-400' : 'text-orange-700 dark:text-orange-400'}`}>{t('daily.net')}</span>
                    <span className={`font-bold text-sm sm:text-base ${dailyNetFlow[mobileDay-1] >= 0 ? 'text-blue-800 dark:text-blue-300' : 'text-orange-800 dark:text-orange-300'}`}>{formatNumber(dailyNetFlow[mobileDay-1])}</span>
                </div>
            </div>

            {/* Input Lists */}
            <div className="space-y-6">
                <div>
                    <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase mb-2 px-1">{t('daily.outflow_section')}</h3>
                    {outflowCategories.map(cat => <MobileCategoryInput key={cat} category={cat} />)}
                    {outflowCategories.length === 0 && <p className="text-sm text-gray-400 text-center py-4">{t('daily.no_categories')}</p>}
                </div>

                <div>
                     <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase mb-2 px-1">{t('daily.inflow_section')}</h3>
                    {inflowCategories.map(cat => <MobileCategoryInput key={cat} category={cat} />)}
                    {inflowCategories.length === 0 && <p className="text-sm text-gray-400 text-center py-4">{t('daily.no_categories')}</p>}
                </div>
            </div>
        </div>

        {/* --- DESKTOP VIEW (Grid Table) --- */}
        <div className="hidden md:block">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg">
                <div ref={topScrollbarRef} className="overflow-x-auto overflow-y-hidden h-3">
                    <div style={{ width: `${tableWidth}px`, height: '1px' }}></div>
                </div>
                <div ref={tableContainerRef} className="overflow-x-auto">
                    <table ref={tableRef} className="w-full border-collapse" style={{ minWidth: `${200 + (daysInMonth * 112) + (3 * 120)}px` }}>
                        <thead className="sticky top-0 z-[4]">
                        <tr className="bg-gray-200 dark:bg-gray-700 text-sm">
                            <th className="text-right rtl:text-right ltr:text-left p-2 sticky right-0 rtl:right-0 ltr:left-0 bg-gray-200 dark:bg-gray-700 min-w-[200px] z-[5] align-middle">{t('common.category')} / {t('common.date')}</th>
                            {days.map(day => {
                            const date = new Date(year, month, day);
                            const dayName = DAYS[date.getDay()];
                            return (
                                <th key={day} className="p-2 w-28 min-w-[112px]">
                                <div className="flex flex-col items-center justify-center">
                                    <span className="font-semibold text-base">{day}</span>
                                    <span className="text-xs font-normal text-gray-600 dark:text-gray-400 mt-1">{dayName}</span>
                                </div>
                                </th>
                            );
                            })}
                            {/* Summary Headers */}
                            <th className="p-2 bg-teal-600 text-white min-w-[120px] border-l-2 border-r-2 border-teal-400 dark:border-teal-500 align-middle">{t('daily.period_1_10')}</th>
                            <th className="p-2 bg-teal-600 text-white min-w-[120px] border-l-2 border-r-2 border-teal-400 dark:border-teal-500 align-middle">{t('daily.period_11_20')}</th>
                            <th className="p-2 bg-teal-600 text-white min-w-[120px] border-l-2 border-r-2 border-teal-400 dark:border-teal-500 align-middle">{t('daily.period_21_end')}</th>
                        </tr>
                        </thead>
                        <tbody>
                        {renderSection(t('daily.inflow_section'), inflowCategories)}
                        {renderTotalsRow(t('daily.total_inflow'), dailyInflows, true)}
                        {renderSection(t('daily.outflow_section'), outflowCategories)}
                        {renderTotalsRow(t('daily.total_outflow'), dailyOutflows, true)}
                        {renderTotalsRow(t('daily.net_cashflow'), dailyNetFlow, false, true)}
                        <tr className="bg-green-100 dark:bg-green-900/50 font-bold border-t-2 border-gray-300 dark:border-gray-600">
                            <td className="text-right rtl:text-right ltr:text-left p-2 pr-4 rtl:pr-4 ltr:pl-4 sticky right-0 rtl:right-0 ltr:left-0 bg-green-100 dark:bg-green-900/50 whitespace-nowrap z-[3]">{t('daily.closing_balance')}</td>
                            {cumulativeBalance.map((value, index) => (
                                <td key={index} className={`p-2 text-center text-sm ${value < 0 ? 'text-red-500' : 'text-green-700 dark:text-green-400'}`}>
                                {formatNumber(value)}
                                </td>
                            ))}
                            {/* Summary Cells */}
                            <td className={`p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500 ${cumulativeBalance.length > 9 && cumulativeBalance[9] < 0 ? 'text-red-500' : 'text-green-700 dark:text-green-400'}`}>{formatNumber(cumulativeBalance[9])}</td>
                            <td className={`p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500 ${cumulativeBalance.length > 19 && cumulativeBalance[19] < 0 ? 'text-red-500' : 'text-green-700 dark:text-green-400'}`}>{formatNumber(cumulativeBalance[19])}</td>
                            <td className={`p-2 text-center text-sm font-semibold bg-teal-100 dark:bg-teal-900/50 border-l-2 border-r-2 border-teal-400 dark:border-teal-500 ${cumulativeBalance.length > 0 && cumulativeBalance[daysInMonth - 1] < 0 ? 'text-red-500' : 'text-green-700 dark:text-green-400'}`}>{formatNumber(cumulativeBalance[daysInMonth - 1])}</td>
                        </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="mt-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
                <h3 className="text-xl font-bold mb-4 text-teal-600 dark:text-teal-400">
                    {t('daily.avg_daily_spending')}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    <div className="col-span-2 md:col-span-3 lg:col-span-4 xl:col-span-5 p-4 bg-blue-50 dark:bg-blue-900/50 rounded-lg text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">{t('daily.total_avg_daily')}</p>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                            {formatNumber(dailyAverages.overall)}
                        </p>
                    </div>
                    {outflowCategories.map(category => (
                        <div key={category} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 truncate" title={category}>{category}</p>
                            <p className="text-lg font-bold text-gray-800 dark:text-gray-200 mt-1">
                                {formatNumber(dailyAverages.individual[category])}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    </>
  );
};