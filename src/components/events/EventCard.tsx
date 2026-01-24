import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Calendar, MapPin, Users, Bookmark, IndianRupee } from 'lucide-react';
import { Event } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useIsBookmarked, useToggleBookmark } from '@/hooks/useBookmarks';
import { useEventRegistrationCount } from '@/hooks/useEvents';

import eventCultural from '@/assets/event-cultural.jpg';
import eventTechnical from '@/assets/event-technical.jpg';
import eventSports from '@/assets/event-sports.jpg';

const categoryImages: Record<string, string> = {
  Cultural: eventCultural,
  Technical: eventTechnical,
  Sports: eventSports,
  Academic: eventTechnical,
  Workshop: eventCultural,
  Seminar: eventTechnical,
};

const categoryColors: Record<string, string> = {
  Cultural: 'bg-pink-500/10 text-pink-600 border-pink-500/20',
  Technical: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  Sports: 'bg-green-500/10 text-green-600 border-green-500/20',
  Academic: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  Workshop: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
  Seminar: 'bg-cyan-500/10 text-cyan-600 border-cyan-500/20',
};

interface EventCardProps {
  event: Event;
  index?: number;
}

export function EventCard({ event, index = 0 }: EventCardProps) {
  const { user } = useAuth();
  const { data: isBookmarked } = useIsBookmarked(event.id);
  const { mutate: toggleBookmark, isPending } = useToggleBookmark();
  const { data: registrationCount } = useEventRegistrationCount(event.id);

  const spotsLeft = event.capacity - (registrationCount || 0);
  const isSoldOut = spotsLeft <= 0;
  const imageUrl = event.image_url || categoryImages[event.category] || eventCultural;

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    toggleBookmark({ eventId: event.id, isBookmarked: !!isBookmarked });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
    >
      <Link to={`/events/${event.id}`} className="block group">
        <div className="bg-card rounded-2xl overflow-hidden border border-border shadow-sm hover-lift">
          {/* Image */}
          <div className="relative aspect-[16/10] overflow-hidden">
            <img
              src={imageUrl}
              alt={event.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            
            {/* Category Badge */}
            <div className="absolute top-3 left-3">
              <Badge className={`${categoryColors[event.category]} border`}>
                {event.category}
              </Badge>
            </div>

            {/* Bookmark Button */}
            {user && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleBookmark}
                disabled={isPending}
                className="absolute top-3 right-3 bg-white/20 backdrop-blur-sm hover:bg-white/40 text-white h-9 w-9"
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              </Button>
            )}

            {/* Price Tag */}
            <div className="absolute bottom-3 right-3">
              <div className="bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1.5 flex items-center gap-1">
                {event.price > 0 ? (
                  <>
                    <IndianRupee className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-primary">{event.price}</span>
                  </>
                ) : (
                  <span className="font-semibold text-green-600">Free</span>
                )}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-5">
            <h3 className="font-display font-semibold text-lg text-foreground mb-2 line-clamp-1 group-hover:text-primary transition-colors">
              {event.title}
            </h3>
            
            {event.short_description && (
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {event.short_description}
              </p>
            )}

            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                <span>{format(new Date(event.start_date), 'MMM d, yyyy')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                <span className="truncate max-w-[120px]">{event.location}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                {isSoldOut ? (
                  <span className="text-destructive font-medium">Sold Out</span>
                ) : (
                  <span>{spotsLeft} spots left</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
