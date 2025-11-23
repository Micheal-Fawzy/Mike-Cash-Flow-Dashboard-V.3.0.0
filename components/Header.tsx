
import React, { useRef } from 'react';
import type { View } from '../App.tsx';
import { MONTHS_AR, MONTHS_EN } from '../constants.ts';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface HeaderProps {
  currentView: View;
  setCurrentView: (view: View) => void;
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  onImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onExport: () => void;
  logo: string | null;
  onLogoChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const ArrowLeftIcon: React.FC<{className: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
  </svg>
);

const ArrowRightIcon: React.FC<{className: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
  </svg>
);

const DownloadIcon: React.FC<{className: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

const UploadIcon: React.FC<{className: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
  </svg>
);

const ImageIcon: React.FC<{className: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Z" />
    </svg>
);

const SunIcon: React.FC<{className: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
    </svg>
);

const MoonIcon: React.FC<{className: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
    </svg>
);

const LanguageIcon: React.FC<{className: string}> = ({className}) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418" />
  </svg>
);

export const Header: React.FC<HeaderProps> = ({ currentView, setCurrentView, selectedDate, onDateChange, onImport, onExport, logo, onLogoChange, isDarkMode, toggleTheme }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const { t, language, toggleLanguage } = useLanguage();

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleLogoClick = () => {
    logoInputRef.current?.click();
  };

  const handleMonthChange = (increment: number) => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + increment);
    onDateChange(newDate);
  };

  const handleYearChange = (increment: number) => {
    const newDate = new Date(selectedDate);
    newDate.setFullYear(newDate.getFullYear() + increment);
    onDateChange(newDate);
  };
  
  const MONTHS = language === 'ar' ? MONTHS_AR : MONTHS_EN;

  return (
    <header className="bg-white dark:bg-gray-800 shadow-md p-3 md:p-4 sticky top-0 z-20 transition-colors duration-300">
      <div className="container mx-auto flex flex-row justify-between items-center gap-2 md:gap-4">
        <div className="flex items-center gap-2 md:gap-4">
            <div className="flex items-center gap-2 md:gap-4">
                <input
                    type="file"
                    ref={logoInputRef}
                    onChange={onLogoChange}
                    style={{ display: 'none' }}
                    accept="image/png, image/jpeg, image/gif"
                />
                <button
                    onClick={handleLogoClick}
                    className={`flex-shrink-0 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 rounded-lg ${
                        logo 
                        ? 'h-12 md:h-20 w-auto bg-transparent hover:opacity-80' 
                        : 'w-10 h-10 md:w-14 md:h-14 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center hover:ring-2 hover:ring-teal-500'
                    }`}
                    aria-label="Change company logo"
                    title={t('app_title')}
                >
                    {logo ? (
                        <img src={logo} alt="Company Logo" className="h-full w-auto object-contain max-w-[180px] md:max-w-[250px]" />
                    ) : (
                        <ImageIcon className="w-6 h-6 md:w-8 md:h-8 text-gray-500 dark:text-gray-400" />
                    )}
                </button>
                <h1 className="text-lg md:text-2xl font-bold text-teal-600 dark:text-teal-400 truncate hidden sm:block">{t('app_title')}</h1>
            </div>
        </div>
        
        {(currentView === 'daily' || currentView === 'monthly' || currentView === 'budget') && (
            <div className="flex items-center gap-1 md:gap-4 bg-gray-100 dark:bg-gray-700 p-1 md:p-2 rounded-lg text-sm md:text-base">
              <div className="flex items-center gap-0.5 md:gap-1">
                <button onClick={() => handleYearChange(language === 'ar' ? -1 : 1)} className="p-1 md:p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"><ArrowRightIcon className="w-4 h-4 md:w-5 md:h-5 rtl:rotate-180" /></button>
                <span className="font-semibold w-8 md:w-12 text-center text-gray-800 dark:text-gray-200">{selectedDate.getFullYear()}</span>
                <button onClick={() => handleYearChange(language === 'ar' ? 1 : -1)} className="p-1 md:p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"><ArrowLeftIcon className="w-4 h-4 md:w-5 md:h-5 rtl:rotate-180" /></button>
              </div>
              {(currentView === 'daily' || currentView === 'budget') && (
                <div className="flex items-center gap-0.5 md:gap-1 border-r border-gray-300 dark:border-gray-600 pr-1 md:pr-2 mr-1 md:mr-0 rtl:border-r rtl:border-l-0 ltr:border-l ltr:border-r-0">
                  <button onClick={() => handleMonthChange(language === 'ar' ? -1 : -1)} className="p-1 md:p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"><ArrowRightIcon className="w-4 h-4 md:w-5 md:h-5 rtl:rotate-180" /></button>
                  <span className="font-semibold w-16 md:w-20 text-center text-gray-800 dark:text-gray-200">{MONTHS[selectedDate.getMonth()]}</span>
                  <button onClick={() => handleMonthChange(language === 'ar' ? 1 : 1)} className="p-1 md:p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"><ArrowLeftIcon className="w-4 h-4 md:w-5 md:h-5 rtl:rotate-180" /></button>
                </div>
              )}
            </div>
        )}

        <div className="flex items-center gap-2">
            {/* Language Toggle */}
            <button 
                onClick={toggleLanguage} 
                className="p-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-gray-700 dark:text-gray-300 font-bold w-10 h-10 flex items-center justify-center"
                title={language === 'ar' ? 'Switch to English' : 'التحويل للعربية'}
            >
                {language === 'ar' ? 'EN' : 'ع'}
            </button>

            <button 
                onClick={toggleTheme} 
                className="p-2 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-gray-700 dark:text-yellow-400"
                title={isDarkMode ? 'Light Mode' : 'Dark Mode'}
            >
                {isDarkMode ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
            </button>
          
          <nav className="hidden md:flex gap-2 p-1 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-x-auto">
            {['daily', 'monthly', 'budget', 'assets', 'all'].map(view => (
                <button
                key={view}
                onClick={() => setCurrentView(view as View)}
                className={`px-3 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                    currentView === view ? 'bg-teal-600 text-white shadow' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                }`}
                >
                {t(`nav.${view === 'all' ? 'history' : view}`)}
                </button>
            ))}
          </nav>
           <input
                type="file"
                ref={fileInputRef}
                onChange={onImport}
                style={{ display: 'none' }}
                accept=".xlsx, .xls"
            />
            <div className="flex gap-1">
                <button
                    onClick={handleImportClick}
                    className="flex items-center gap-2 p-2 md:px-3 md:py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                    aria-label="Import from Excel"
                    title={t('common.import')}
                >
                    <UploadIcon className="w-5 h-5" />
                    <span className="hidden lg:inline">{t('common.import')}</span>
                </button>
                <button
                    onClick={onExport}
                    className="flex items-center gap-2 p-2 md:px-3 md:py-2 text-sm font-semibold text-gray-600 dark:text-gray-300 bg-gray-200 dark:bg-gray-700 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                    aria-label="Export to Excel"
                    title={t('common.export')}
                >
                    <DownloadIcon className="w-5 h-5" />
                    <span className="hidden lg:inline">{t('common.export')}</span>
                </button>
            </div>
        </div>
      </div>
    </header>
  );
};
