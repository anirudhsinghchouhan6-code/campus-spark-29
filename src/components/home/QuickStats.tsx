import { motion } from 'framer-motion';
import { Calendar, Users, Award, Building } from 'lucide-react';

const stats = [
  { icon: Calendar, value: '500+', label: 'Events Hosted', color: 'bg-primary/10 text-primary' },
  { icon: Users, value: '25,000+', label: 'Students Engaged', color: 'bg-accent/10 text-accent-foreground' },
  { icon: Award, value: '150+', label: 'Awards Won', color: 'bg-primary/10 text-primary' },
  { icon: Building, value: '50+', label: 'Partner Organizations', color: 'bg-accent/10 text-accent-foreground' },
];

export function QuickStats() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: index * 0.1 }}
          className="bg-card rounded-2xl p-6 border border-border text-center hover-lift"
        >
          <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center mx-auto mb-4`}>
            <stat.icon className="w-6 h-6" />
          </div>
          <p className="font-display text-2xl md:text-3xl font-bold text-foreground mb-1">
            {stat.value}
          </p>
          <p className="text-sm text-muted-foreground">{stat.label}</p>
        </motion.div>
      ))}
    </div>
  );
}
