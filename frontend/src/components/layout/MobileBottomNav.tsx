import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Repeat, Compass, Sparkles, ArrowLeftRight, User as UserIcon } from 'lucide-react';
import { ProductNavigationMobile } from './ProductNavigation';

export const MobileBottomNav: React.FC = () => {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (!currentUser) return null;

  const primaryItems = [
    { label: 'Feed', path: '/feed', icon: Repeat },
    { label: 'Discover', path: '/discover', icon: Compass },
    { label: 'Matches', path: '/matches', icon: Sparkles },
    { label: 'Exchanges', path: '/exchanges', icon: ArrowLeftRight },
    { label: 'Profile', path: `/profile/${currentUser.id}`, icon: UserIcon },
  ];

  return (
    <nav aria-label="Primary navigation" className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#e4e6e9] bg-white/95 px-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 shadow-lg backdrop-blur-md md:hidden">
      {primaryItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
        return <Link key={item.path} to={item.path} aria-current={isActive ? 'page' : undefined} className={`flex min-h-11 flex-1 flex-col items-center justify-center rounded-lg px-1 py-1 text-[10px] font-medium transition-colors ${isActive ? 'font-bold text-[#d31d24]' : 'text-slate-500 hover:text-slate-800'}`}><Icon aria-hidden="true" className={`h-5 w-5 ${isActive ? 'text-[#d31d24]' : 'text-slate-500'}`} /><span className="mt-0.5">{item.label}</span></Link>;
      })}
      <ProductNavigationMobile />
    </nav>
  );
};
