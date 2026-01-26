import { format } from 'date-fns';
import { Calendar, MapPin, Users, IndianRupee } from 'lucide-react';
import { Event } from '@/lib/types';
import { Badge } from '@/components/ui/badge';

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
  Cultural: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  Technical: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  Sports: 'bg-green-500/10 text-green-400 border-green-500/20',
  Academic: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  Workshop: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  Seminar: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
};

interface EventPreviewCardProps {
  event: Partial<Event>;
}

export function EventPreviewCard({ event }: EventPreviewCardProps) {
  const imageUrl = event.image_url || categoryImages[event.category || 'Cultural'] || eventCultural;

  return (
    <div className="bg-white/5 rounded-2xl overflow-hidden border border-white/10">
      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={imageUrl}
          alt={event.title || 'Event'}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        
        {/* Category Badge */}
        {event.category && (
          <div className="absolute top-3 left-3">
            <Badge className={`${categoryColors[event.category]} border`}>
              {event.category}
            </Badge>
          </div>
        )}

        {/* Price Tag */}
        <div className="absolute bottom-3 right-3">
          <div className="bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1.5 flex items-center gap-1">
            {(event.price || 0) > 0 ? (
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
        <h3 className="font-display font-semibold text-lg text-white mb-2 line-clamp-1">
          {event.title || 'Event Title'}
        </h3>
        
        {event.short_description && (
          <p className="text-sm text-white/60 mb-4 line-clamp-2">
            {event.short_description}
          </p>
        )}

        <div className="flex flex-wrap gap-4 text-sm text-white/50">
          {event.start_date && (
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>{format(new Date(event.start_date), 'MMM d, yyyy')}</span>
            </div>
          )}
          {event.location && (
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              <span className="truncate max-w-[120px]">{event.location}</span>
            </div>
          )}
          {event.capacity && (
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              <span>{event.capacity} spots</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
