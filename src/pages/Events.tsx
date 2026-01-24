import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layout } from '@/components/layout/Layout';
import { EventCard } from '@/components/events/EventCard';
import { EventFilters } from '@/components/events/EventFilters';
import { useEvents } from '@/hooks/useEvents';
import { EventCategory } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

export default function Events() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState<EventCategory | 'all'>(
    (searchParams.get('category') as EventCategory) || 'all'
  );
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [priceRange, setPriceRange] = useState<'free' | 'paid' | 'all'>('all');

  const { data: events, isLoading } = useEvents({
    search,
    category,
    startDate: date,
    priceRange,
  });

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category !== 'all') params.set('category', category);
    setSearchParams(params, { replace: true });
  }, [search, category, setSearchParams]);

  const handleClear = () => {
    setSearch('');
    setCategory('all');
    setDate(undefined);
    setPriceRange('all');
  };

  return (
    <Layout>
      <div className="min-h-screen bg-muted/20 py-8">
        <div className="container mx-auto px-4">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-4">
              Discover Events
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Find and register for cultural festivals, technical workshops, sports events, and more
            </p>
          </motion.div>

          {/* Filters */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8"
          >
            <EventFilters
              search={search}
              category={category}
              date={date}
              priceRange={priceRange}
              onSearchChange={setSearch}
              onCategoryChange={setCategory}
              onDateChange={setDate}
              onPriceChange={setPriceRange}
              onClear={handleClear}
            />
          </motion.div>

          {/* Results Count */}
          {!isLoading && events && (
            <p className="text-muted-foreground mb-6">
              Showing {events.length} event{events.length !== 1 ? 's' : ''}
              {search && ` for "${search}"`}
              {category !== 'all' && ` in ${category}`}
            </p>
          )}

          {/* Events Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl overflow-hidden border border-border">
                  <Skeleton className="aspect-[16/10]" />
                  <div className="p-5 space-y-3">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : events && events.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event, index) => (
                <EventCard key={event.id} event={event} index={index} />
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                <span className="text-4xl">🎭</span>
              </div>
              <h3 className="font-display text-2xl font-semibold text-foreground mb-2">
                No events found
              </h3>
              <p className="text-muted-foreground mb-6">
                Try adjusting your filters or search terms
              </p>
              <button
                onClick={handleClear}
                className="text-primary hover:underline"
              >
                Clear all filters
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </Layout>
  );
}
