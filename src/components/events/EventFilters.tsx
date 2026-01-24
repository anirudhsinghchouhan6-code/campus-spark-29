import { useState } from 'react';
import { Search, Calendar, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { EventCategory } from '@/lib/types';

interface EventFiltersProps {
  onSearchChange: (search: string) => void;
  onCategoryChange: (category: EventCategory | 'all') => void;
  onDateChange: (date: Date | undefined) => void;
  onPriceChange: (price: 'free' | 'paid' | 'all') => void;
  search: string;
  category: EventCategory | 'all';
  date: Date | undefined;
  priceRange: 'free' | 'paid' | 'all';
  onClear: () => void;
}

const categories: (EventCategory | 'all')[] = ['all', 'Cultural', 'Technical', 'Sports', 'Academic', 'Workshop', 'Seminar'];

export function EventFilters({
  onSearchChange,
  onCategoryChange,
  onDateChange,
  onPriceChange,
  search,
  category,
  date,
  priceRange,
  onClear,
}: EventFiltersProps) {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const hasFilters = search || category !== 'all' || date || priceRange !== 'all';

  return (
    <div className="bg-card rounded-2xl p-4 md:p-6 border border-border shadow-sm">
      <div className="flex flex-col gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder="Search events, venues, topics..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 h-12 text-base"
          />
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Category */}
          <Select value={category} onValueChange={(v) => onCategoryChange(v as EventCategory | 'all')}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Date */}
          <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-11 justify-start font-normal">
                <Calendar className="mr-2 h-4 w-4" />
                {date ? format(date, 'MMM d, yyyy') : 'Select date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={date}
                onSelect={(d) => {
                  onDateChange(d);
                  setIsCalendarOpen(false);
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>

          {/* Price */}
          <Select value={priceRange} onValueChange={(v) => onPriceChange(v as 'free' | 'paid' | 'all')}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Price" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Prices</SelectItem>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>

          {/* Clear Filters */}
          {hasFilters && (
            <Button variant="ghost" onClick={onClear} className="h-11">
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
