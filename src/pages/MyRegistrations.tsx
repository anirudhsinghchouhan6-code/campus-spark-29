import { useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, MapPin, ArrowLeft, Download, Ticket } from 'lucide-react';
import { toPng } from 'html-to-image';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useRegistrations } from '@/hooks/useRegistrations';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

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

export default function MyRegistrations() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { data: registrations, isLoading } = useRegistrations();
  const ticketRef = useRef<HTMLDivElement>(null);

  if (authLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-16 flex justify-center">
          <Skeleton className="h-8 w-48" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    navigate('/auth');
    return null;
  }

  const upcomingRegistrations = registrations?.filter(
    (r) => r.events && new Date(r.events.end_date) >= new Date() && r.status === 'confirmed'
  ) || [];

  const pastRegistrations = registrations?.filter(
    (r) => r.events && new Date(r.events.end_date) < new Date()
  ) || [];

  const downloadTicket = async (ticketElement: HTMLElement, ticketCode: string) => {
    try {
      const dataUrl = await toPng(ticketElement, { quality: 1.0, pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `ticket-${ticketCode}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Ticket downloaded!');
    } catch (error) {
      toast.error('Failed to download ticket');
    }
  };

  const TicketCard = ({ registration, isPast = false }: { registration: typeof registrations[0]; isPast?: boolean }) => {
    const event = registration.events;
    if (!event) return null;

    const imageUrl = event.image_url || categoryImages[event.category] || eventCultural;
    const ticketData = JSON.stringify({
      ticketCode: registration.ticket_code,
      eventId: event.id,
      attendee: registration.attendee_name,
      email: registration.attendee_email,
    });

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`bg-card rounded-2xl overflow-hidden border border-border ${isPast ? 'opacity-70' : ''}`}
      >
        <div className="relative">
          <img
            src={imageUrl}
            alt={event.title}
            className="w-full h-32 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3">
            <p className="text-white font-semibold truncate">{event.title}</p>
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>{format(new Date(event.start_date), 'MMM d, yyyy')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              <span className="truncate">{event.location}</span>
            </div>
          </div>

          {/* Ticket Info */}
          <div
            ref={ticketRef}
            className="bg-muted rounded-xl p-4 border border-dashed border-border"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground mb-1">Ticket Code</p>
                <p className="font-mono font-semibold text-lg text-primary">{registration.ticket_code}</p>
                <div className="mt-3 space-y-1 text-sm">
                  <p><span className="text-muted-foreground">Name:</span> {registration.attendee_name}</p>
                  <p><span className="text-muted-foreground">Email:</span> {registration.attendee_email}</p>
                  {registration.enrollment_number && (
                    <p><span className="text-muted-foreground">Enrollment:</span> {registration.enrollment_number}</p>
                  )}
                </div>
              </div>
              <div className="shrink-0">
                <div className="bg-white p-2 rounded-lg">
                  <QRCodeSVG value={ticketData} size={80} />
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 mt-4">
            <Link to={`/events/${event.id}`} className="flex-1">
              <Button variant="outline" size="sm" className="w-full">
                View Event
              </Button>
            </Link>
            {!isPast && (
              <Button
                size="sm"
                className="gradient-primary border-0"
                onClick={() => {
                  const ticketElement = ticketRef.current;
                  if (ticketElement) {
                    downloadTicket(ticketElement, registration.ticket_code);
                  }
                }}
              >
                <Download className="w-4 h-4 mr-1" />
                Download
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <Layout>
      <div className="min-h-screen bg-muted/20 py-8">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="font-display text-3xl font-bold text-foreground">My Registrations</h1>
              <p className="text-muted-foreground">View your event tickets and registration history</p>
            </div>
          </div>

          <Tabs defaultValue="upcoming" className="w-full">
            <TabsList className="mb-6">
              <TabsTrigger value="upcoming" className="flex items-center gap-2">
                <Ticket className="w-4 h-4" />
                Upcoming ({upcomingRegistrations.length})
              </TabsTrigger>
              <TabsTrigger value="past">
                Past ({pastRegistrations.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming">
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-80 rounded-2xl" />
                  ))}
                </div>
              ) : upcomingRegistrations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {upcomingRegistrations.map((registration) => (
                    <TicketCard key={registration.id} registration={registration} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                    <Ticket className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-foreground mb-2">
                    No upcoming events
                  </h3>
                  <p className="text-muted-foreground mb-6">
                    You haven't registered for any upcoming events yet.
                  </p>
                  <Link to="/events">
                    <Button className="gradient-primary border-0">Browse Events</Button>
                  </Link>
                </div>
              )}
            </TabsContent>

            <TabsContent value="past">
              {pastRegistrations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {pastRegistrations.map((registration) => (
                    <TicketCard key={registration.id} registration={registration} isPast />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <p className="text-muted-foreground">No past events found.</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </Layout>
  );
}
