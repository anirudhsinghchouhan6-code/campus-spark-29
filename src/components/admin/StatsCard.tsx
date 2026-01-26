import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: 'primary' | 'gold' | 'green' | 'blue';
  index?: number;
}

const colorClasses = {
  primary: 'from-primary/20 to-primary/5 border-primary/30 shadow-primary/20',
  gold: 'from-accent/20 to-accent/5 border-accent/30 shadow-accent/20',
  green: 'from-green-500/20 to-green-500/5 border-green-500/30 shadow-green-500/20',
  blue: 'from-blue-500/20 to-blue-500/5 border-blue-500/30 shadow-blue-500/20',
};

const iconColorClasses = {
  primary: 'text-primary',
  gold: 'text-accent',
  green: 'text-green-400',
  blue: 'text-blue-400',
};

export function StatsCard({ title, value, icon: Icon, trend, color = 'primary', index = 0 }: StatsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className={cn(
        'relative overflow-hidden rounded-2xl p-6',
        'bg-gradient-to-br backdrop-blur-xl border',
        'shadow-xl',
        colorClasses[color]
      )}
    >
      {/* Background Decoration */}
      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/5 blur-2xl" />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className={cn('p-3 rounded-xl bg-white/10', iconColorClasses[color])}>
            <Icon className="w-6 h-6" />
          </div>
          {trend && (
            <div className={cn(
              'px-2 py-1 rounded-full text-xs font-medium',
              trend.isPositive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
            )}>
              {trend.isPositive ? '+' : ''}{trend.value}%
            </div>
          )}
        </div>
        
        <h3 className="text-white/60 text-sm font-medium mb-1">{title}</h3>
        <p className="text-3xl font-bold text-white">{value}</p>
      </div>
    </motion.div>
  );
}
