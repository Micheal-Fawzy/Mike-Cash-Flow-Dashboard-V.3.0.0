import React, { useMemo } from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { Transaction } from '../types.ts';
import { MONTHS_AR, MONTHS_EN } from '../constants.ts';
import type { View } from '../App.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface MonthlyViewProps {
  selectedYear: number;
  transactions: Transaction[];
  onDateChange: (date: Date) => void;
  setCurrentView: (view: View) => void;
  inflowCategories: string[];
  outflowCategories: string[];
}

interface MonthlySummary {
  month: string;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
}

export const MonthlyView: React.FC<MonthlyViewProps> = ({ selectedYear, transactions, onDateChange, setCurrentView, inflowCategories, outflowCategories }) => {
  const { t, locale, language } = useLanguage();
  const MONTHS = language === 'ar' ? MONTHS_AR : MONTHS_EN;

  const formatCurrency = (value: number) => {
    if (value === 0) return "0";
    return new Intl.NumberFormat(locale, { notation: 'compact', compactDisplay: 'short' }).format(value);
  };

  const formatNumber = (num: number) => {
      return new Intl.NumberFormat(locale).format(num);
  };

  const monthlyData = useMemo<MonthlySummary[]>(() => {
    const data: MonthlySummary[] = MONTHS.map(monthName => ({
      month: monthName,
      totalIncome: 0,
      totalExpenses: 0,
      netCashFlow: 0,
    }));

    transactions.forEach(t => {
      const transactionDate = new Date(t.date);
      if (transactionDate.getFullYear() === selectedYear) {
        const monthIndex = transactionDate.getMonth();
        if (inflowCategories.includes(t.category)) {
          data[monthIndex].totalIncome += t.amount;
        } else if (outflowCategories.includes(t.category)) {
          data[monthIndex].totalExpenses += t.amount;
        }
      }
    });

    data.forEach(month => {
      month.netCashFlow = month.totalIncome - month.totalExpenses;
    });

    return data;
  }, [selectedYear, transactions, inflowCategories, outflowCategories, MONTHS]);
  
  const hasData = useMemo(() => monthlyData.some(d => d.totalIncome > 0 || d.totalExpenses > 0), [monthlyData]);

  const totals = useMemo(() => {
    return monthlyData.reduce(
      (acc, month) => {
        acc.totalIncome += month.totalIncome;
        acc.totalExpenses += month.totalExpenses;
        acc.netCashFlow += month.netCashFlow;
        return acc;
      },
      { totalIncome: 0, totalExpenses: 0, netCashFlow: 0 }
    );
  }, [monthlyData]);

  const handleBarClick = (data: any) => {
    if (data && data.activeLabel) {
      const monthName = data.activeLabel;
      const monthIndex = MONTHS.indexOf(monthName);
      
      if (monthIndex > -1) {
        const newDate = new Date(selectedYear, monthIndex, 1);
        onDateChange(newDate);
        setCurrentView('daily');
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Summary Table */}
      <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
        <h2 className="text-xl font-bold mb-4 text-teal-600 dark:text-teal-400">{t('monthly.summary_title')} {selectedYear}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
              <tr>
                <th className="px-6 py-3">{t('monthly.month')}</th>
                <th className="px-6 py-3">{t('monthly.total_income')}</th>
                <th className="px-6 py-3">{t('monthly.total_expenses')}</th>
                <th className="px-6 py-3">{t('monthly.net_flow')}</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.map(data => (
                <tr key={data.month} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                  <td className="px-6 py-4 font-medium whitespace-nowrap">{data.month}</td>
                  <td className="px-6 py-4 text-green-600 dark:text-green-400">{formatNumber(data.totalIncome)}</td>
                  <td className="px-6 py-4 text-red-600 dark:text-red-400">{formatNumber(data.totalExpenses)}</td>
                  <td className={`px-6 py-4 font-semibold ${data.netCashFlow >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-orange-500'}`}>{formatNumber(data.netCashFlow)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="font-bold bg-gray-100 dark:bg-gray-700">
              <tr>
                <td className="px-6 py-3">{t('common.total')}</td>
                <td className="px-6 py-3 text-green-700 dark:text-green-300">{formatNumber(totals.totalIncome)}</td>
                <td className="px-6 py-3 text-red-700 dark:text-red-300">{formatNumber(totals.totalExpenses)}</td>
                <td className={`px-6 py-3 ${totals.netCashFlow >= 0 ? 'text-blue-700 dark:text-blue-300' : 'text-orange-600'}`}>{formatNumber(totals.netCashFlow)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Chart */}
      <div className="lg:col-span-3 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
        <h2 className="text-xl font-bold mb-4 text-teal-600 dark:text-teal-400">{t('monthly.visual_summary')}</h2>
        <div className="w-full h-96">
            {hasData ? (
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart 
                      data={monthlyData} 
                      margin={{ top: 20, right: 20, left: 20, bottom: 5 }}
                      onClick={handleBarClick}
                      style={{ cursor: 'pointer' }}
                    >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)" />
                    <XAxis dataKey="month" tick={{ fill: '#9CA3AF' }} />
                    <YAxis tickFormatter={formatCurrency} tick={{ fill: '#9CA3AF' }} />
                    <Tooltip
                        contentStyle={{ 
                        backgroundColor: 'rgba(31, 41, 55, 0.8)', 
                        borderColor: '#4B5563',
                        borderRadius: '0.5rem',
                        color: '#F9FAFB'
                        }}
                        formatter={(value: number, name: string) => [formatNumber(value), name]}
                    />
                    <Legend />
                    <Bar dataKey="totalIncome" name={t('monthly.total_income')} fill="#10B981" />
                    <Bar dataKey="totalExpenses" name={t('monthly.total_expenses')} fill="#EF4444" />
                    <Line type="monotone" dataKey="netCashFlow" name={t('monthly.net_flow')} stroke="#3B82F6" strokeWidth={2} />
                    </ComposedChart>
                </ResponsiveContainer>
             ) : (
                <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                    {t('monthly.no_data')}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
