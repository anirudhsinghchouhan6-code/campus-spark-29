import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Event, EventCategory } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Switch } from '@/components/ui/switch';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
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
import { cn } from '@/lib/utils';

const categories: EventCategory[] = ['Cultural', 'Technical', 'Sports', 'Academic', 'Workshop', 'Seminar'];

const eventSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional(),
  short_description: z.string().max(200, 'Short description must be under 200 characters').optional(),
  category: z.enum(['Cultural', 'Technical', 'Sports', 'Academic', 'Workshop', 'Seminar']),
  location: z.string().min(2, 'Location is required'),
  venue_address: z.string().optional(),
  start_date: z.date(),
  end_date: z.date(),
  price: z.coerce.number().min(0, 'Price must be 0 or more'),
  capacity: z.coerce.number().min(1, 'Capacity must be at least 1'),
  image_url: z.string().optional(),
  organizer: z.string().optional(),
  contact_email: z.string().email().optional().or(z.literal('')),
  contact_phone: z.string().optional(),
  is_featured: z.boolean(),
  is_published: z.boolean(),
});

type EventFormValues = z.infer<typeof eventSchema>;

interface EventFormProps {
  event?: Event;
  onSubmit: (data: EventFormValues) => void;
  isLoading?: boolean;
}

export function EventForm({ event, onSubmit, isLoading }: EventFormProps) {
  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: event
      ? {
          ...event,
          start_date: new Date(event.start_date),
          end_date: new Date(event.end_date),
          description: event.description || '',
          short_description: event.short_description || '',
          venue_address: event.venue_address || '',
          image_url: event.image_url || '',
          organizer: event.organizer || '',
          contact_email: event.contact_email || '',
          contact_phone: event.contact_phone || '',
          is_featured: event.is_featured || false,
          is_published: event.is_published || true,
        }
      : {
          title: '',
          description: '',
          short_description: '',
          category: 'Cultural',
          location: '',
          venue_address: '',
          start_date: new Date(),
          end_date: new Date(),
          price: 0,
          capacity: 100,
          image_url: '',
          organizer: '',
          contact_email: '',
          contact_phone: '',
          is_featured: false,
          is_published: true,
        },
  });

  const handleSubmit = (data: EventFormValues) => {
    onSubmit({
      ...data,
      start_date: data.start_date,
      end_date: data.end_date,
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Event Title</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Enter event title" className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="bg-white/10 border-white/20 text-white">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="short_description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-white/80">Short Description</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Brief description (max 200 chars)" className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-white/80">Full Description</FormLabel>
              <FormControl>
                <Textarea {...field} placeholder="Detailed event description" rows={5} className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Location</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="e.g., Main Auditorium" className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="venue_address"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Venue Address</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Full address" className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="start_date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel className="text-white/80">Start Date & Time</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className={cn(
                          'w-full pl-3 text-left font-normal bg-white/10 border-white/20 text-white',
                          !field.value && 'text-white/40'
                        )}
                      >
                        {field.value ? format(field.value, 'PPP p') : 'Pick a date'}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="end_date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel className="text-white/80">End Date & Time</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className={cn(
                          'w-full pl-3 text-left font-normal bg-white/10 border-white/20 text-white',
                          !field.value && 'text-white/40'
                        )}
                      >
                        {field.value ? format(field.value, 'PPP p') : 'Pick a date'}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Price (₹)</FormLabel>
                <FormControl>
                  <Input {...field} type="number" min={0} className="bg-white/10 border-white/20 text-white" />
                </FormControl>
                <FormDescription className="text-white/40">Enter 0 for free events</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="capacity"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Capacity</FormLabel>
                <FormControl>
                  <Input {...field} type="number" min={1} className="bg-white/10 border-white/20 text-white" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="image_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Image URL</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="https://..." className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FormField
            control={form.control}
            name="organizer"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Organizer</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Organizing body" className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="contact_email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Contact Email</FormLabel>
                <FormControl>
                  <Input {...field} type="email" placeholder="contact@example.com" className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="contact_phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white/80">Contact Phone</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="+91 1234567890" className="bg-white/10 border-white/20 text-white placeholder:text-white/40" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex flex-wrap gap-8">
          <FormField
            control={form.control}
            name="is_featured"
            render={({ field }) => (
              <FormItem className="flex items-center gap-3">
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <FormLabel className="text-white/80 !mt-0">Featured Event</FormLabel>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="is_published"
            render={({ field }) => (
              <FormItem className="flex items-center gap-3">
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <FormLabel className="text-white/80 !mt-0">Published</FormLabel>
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <Button type="submit" disabled={isLoading} className="gradient-primary border-0 px-8">
            {isLoading ? 'Saving...' : event ? 'Update Event' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
