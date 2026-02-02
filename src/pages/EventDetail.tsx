import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  IndianRupee,
  Bookmark,
  Share2,
  ArrowLeft,
  Mail,
  Phone,
  Loader2,
  CheckCircle,
  Copy,
  Check,
  CreditCard,
  Tag,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useEvent, useEventRegistrationCount, useRegisterForEvent } from '@/hooks/useEvents';
import { useAuth } from '@/hooks/useAuth';
import { useIsBookmarked, useToggleBookmark } from '@/hooks/useBookmarks';
import { useUserEventRegistration } from '@/hooks/useRegistrations';
import { useRazorpayPayment } from '@/hooks/usePayments';
import { useValidateCoupon } from '@/hooks/useCoupons';
import { useRegistrationQuestions, useSaveAnswers } from '@/hooks/useRegistrationQuestions';
import { toast } from 'sonner';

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

const registrationSchema = z.object({
  attendeeName: z.string().min(2, 'Name must be at least 2 characters'),
  attendeeEmail: z.string().email('Please enter a valid email'),
  enrollmentNumber: z.string().regex(/^25[A-Z]\d{5}$/, 'Format: 25X21011 (e.g., 25A21011)').optional().or(z.literal('')),
});

type RegistrationFormData = z.infer<typeof registrationSchema>;

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ discount: number; finalAmount: number; code: string } | null>(null);
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>({});
  
  const { user, profile } = useAuth();
  const { data: event, isLoading, error } = useEvent(id!);
  const { data: registrationCount } = useEventRegistrationCount(id!);
  const { data: existingRegistration } = useUserEventRegistration(id!);
  const { data: isBookmarked } = useIsBookmarked(id!);
  const { mutate: toggleBookmark, isPending: isBookmarking } = useToggleBookmark();
  const { mutate: register, isPending: isRegistering } = useRegisterForEvent();
  const { initiatePayment, isLoading: isPaymentLoading } = useRazorpayPayment();
  const { mutate: validateCoupon, isPending: isValidatingCoupon } = useValidateCoupon();
  const { data: questions } = useRegistrationQuestions(id);
  const { mutate: saveAnswers } = useSaveAnswers();

  const form = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      attendeeName: profile?.display_name || '',
      attendeeEmail: user?.email || '',
      enrollmentNumber: profile?.enrollment_number || '',
    },
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-8 w-32 mb-6" />
          <Skeleton className="aspect-[21/9] rounded-2xl mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <div>
              <Skeleton className="h-64 rounded-2xl" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !event) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="font-display text-3xl font-bold mb-4">Event Not Found</h1>
          <p className="text-muted-foreground mb-8">The event you're looking for doesn't exist or has been removed.</p>
          <Link to="/events">
            <Button>Browse Events</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const imageUrl = event.image_url || categoryImages[event.category] || eventCultural;
  const spotsLeft = event.capacity - (registrationCount || 0);
  const isSoldOut = spotsLeft <= 0;
  const isRegistered = !!existingRegistration;

  const handleBookmark = () => {
    if (!user) {
      toast.error('Please sign in to bookmark events');
      navigate('/auth');
      return;
    }
    toggleBookmark({ eventId: event.id, isBookmarked: !!isBookmarked });
  };

  const shareUrl = window.location.href;

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setIsCopied(true);
    toast.success('Link copied to clipboard!');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: event.title,
        text: event.short_description || event.description || '',
        url: shareUrl,
      });
    }
  };

  const handleApplyCoupon = () => {
    if (!couponCode.trim() || !event) return;
    
    validateCoupon(
      { code: couponCode, eventId: event.id, amount: event.price },
      {
        onSuccess: (result) => {
          setAppliedCoupon({
            discount: result.discount,
            finalAmount: result.finalAmount,
            code: result.coupon.code,
          });
          toast.success(`Coupon applied! You save ₹${result.discount}`);
        },
      }
    );
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
  };

  const handleRegister = async (data: RegistrationFormData) => {
    if (!user) {
      toast.error('Please sign in to register');
      navigate('/auth');
      return;
    }

    // Validate required questions
    const requiredQuestions = questions?.filter(q => q.is_required) || [];
    for (const q of requiredQuestions) {
      if (!questionAnswers[q.id]?.trim()) {
        toast.error(`Please answer: ${q.question}`);
        return;
      }
    }

    const finalAmount = appliedCoupon ? appliedCoupon.finalAmount : event.price;

    // For paid events, use Razorpay
    if (finalAmount > 0) {
      setIsPaymentProcessing(true);
      try {
        await initiatePayment({
          amount: finalAmount,
          eventId: event.id,
          eventTitle: event.title,
          attendeeName: data.attendeeName,
          attendeeEmail: data.attendeeEmail,
          enrollmentNumber: data.enrollmentNumber || undefined,
          bookingType: 'event',
          onSuccess: (registration) => {
            // Save question answers if there's a registration ID
            if (registration?.id && Object.keys(questionAnswers).length > 0) {
              const answers = Object.entries(questionAnswers).map(([question_id, answer]) => ({
                question_id,
                answer,
              }));
              saveAnswers({ registrationId: registration.id, answers });
            }
            setIsDialogOpen(false);
            form.reset();
            setAppliedCoupon(null);
            setCouponCode('');
            setQuestionAnswers({});
            setIsPaymentProcessing(false);
          },
          onCancel: () => {
            setIsPaymentProcessing(false);
            toast.info('Payment cancelled');
          },
        });
      } catch (error) {
        setIsPaymentProcessing(false);
        toast.error(error instanceof Error ? error.message : 'Payment failed');
      }
    } else {
      // For free events, register directly
      register(
        {
          eventId: event.id,
          attendeeName: data.attendeeName,
          attendeeEmail: data.attendeeEmail,
          enrollmentNumber: data.enrollmentNumber || undefined,
        },
        {
          onSuccess: (registration) => {
            // Save question answers
            if (registration && Object.keys(questionAnswers).length > 0) {
              const answers = Object.entries(questionAnswers).map(([question_id, answer]) => ({
                question_id,
                answer,
              }));
              saveAnswers({ registrationId: registration.id, answers });
            }
            setIsDialogOpen(false);
            form.reset();
            setQuestionAnswers({});
          },
        }
      );
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-muted/20">
        {/* Hero Image */}
        <div className="relative h-[40vh] md:h-[50vh] overflow-hidden">
          <img
            src={imageUrl}
            alt={event.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          
          {/* Back Button */}
          <div className="absolute top-4 left-4">
            <Button
              variant="ghost"
              onClick={() => navigate(-1)}
              className="bg-white/20 backdrop-blur-sm hover:bg-white/40 text-white"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>

          {/* Action Buttons */}
          <div className="absolute top-4 right-4 flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBookmark}
              disabled={isBookmarking}
              className="bg-white/20 backdrop-blur-sm hover:bg-white/40 text-white h-10 w-10"
            >
              <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-current' : ''}`} />
            </Button>
            <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="bg-white/20 backdrop-blur-sm hover:bg-white/40 text-white h-10 w-10"
                >
                  <Share2 className="w-5 h-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Share Event</DialogTitle>
                  <DialogDescription>
                    Share "{event.title}" with friends and colleagues
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {/* Share Link */}
                  <div className="flex items-center gap-2">
                    <Input
                      value={shareUrl}
                      readOnly
                      className="flex-1 bg-muted text-sm"
                    />
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={handleCopyLink}
                      className="shrink-0"
                    >
                      {isCopied ? (
                        <Check className="w-4 h-4 text-primary" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>

                  {/* Share Options */}
                  <div className="flex flex-wrap gap-2">
                    {navigator.share && (
                      <Button
                        variant="outline"
                        onClick={handleNativeShare}
                        className="flex-1"
                      >
                        <Share2 className="w-4 h-4 mr-2" />
                        Share
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`Check out ${event.title}: ${shareUrl}`)}`, '_blank')}
                      className="flex-1"
                    >
                      WhatsApp
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out ${event.title}`)}&url=${encodeURIComponent(shareUrl)}`, '_blank')}
                      className="flex-1"
                    >
                      Twitter
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="container mx-auto px-4 -mt-20 relative z-10 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-2"
            >
              <div className="bg-card rounded-2xl p-6 md:p-8 border border-border shadow-lg">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <Badge className={`${categoryColors[event.category]} border`}>
                    {event.category}
                  </Badge>
                  {event.is_featured && (
                    <Badge className="bg-gold/10 text-gold border-gold/20 border">
                      Featured
                    </Badge>
                  )}
                </div>

                <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
                  {event.title}
                </h1>

                {/* Event Meta */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 pb-6 border-b border-border">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Date</p>
                      <p className="font-medium text-foreground">
                        {format(new Date(event.start_date), 'EEEE, MMMM d, yyyy')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-muted-foreground">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Time</p>
                      <p className="font-medium text-foreground">
                        {format(new Date(event.start_date), 'h:mm a')} - {format(new Date(event.end_date), 'h:mm a')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-muted-foreground">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Location</p>
                      <p className="font-medium text-foreground">{event.location}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-muted-foreground">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Capacity</p>
                      <p className="font-medium text-foreground">
                        {registrationCount || 0} / {event.capacity} registered
                      </p>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-6">
                  <h2 className="font-display text-xl font-semibold mb-3">About This Event</h2>
                  <div className="prose prose-sm max-w-none text-muted-foreground">
                    <p>{event.description || event.short_description || 'No description available.'}</p>
                  </div>
                </div>

                {/* Venue */}
                {event.venue_address && (
                  <div className="mb-6">
                    <h2 className="font-display text-xl font-semibold mb-3">Venue</h2>
                    <p className="text-muted-foreground">{event.venue_address}</p>
                    {event.latitude && event.longitude && (
                      <a
                        href={`https://www.google.com/maps?q=${event.latitude},${event.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-primary hover:underline mt-2"
                      >
                        <MapPin className="w-4 h-4" />
                        View on Google Maps
                      </a>
                    )}
                  </div>
                )}

                {/* Contact */}
                {(event.contact_email || event.contact_phone || event.organizer) && (
                  <div>
                    <h2 className="font-display text-xl font-semibold mb-3">Contact</h2>
                    <div className="space-y-2 text-muted-foreground">
                      {event.organizer && <p>Organized by: <span className="text-foreground">{event.organizer}</span></p>}
                      {event.contact_email && (
                        <a href={`mailto:${event.contact_email}`} className="flex items-center gap-2 hover:text-primary">
                          <Mail className="w-4 h-4" />
                          {event.contact_email}
                        </a>
                      )}
                      {event.contact_phone && (
                        <a href={`tel:${event.contact_phone}`} className="flex items-center gap-2 hover:text-primary">
                          <Phone className="w-4 h-4" />
                          {event.contact_phone}
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Sidebar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="bg-card rounded-2xl p-6 border border-border shadow-lg sticky top-24">
                {/* Price */}
                <div className="text-center pb-6 border-b border-border">
                  {event.price > 0 ? (
                    <div className="flex items-center justify-center gap-1">
                      <IndianRupee className="w-8 h-8 text-primary" />
                      <span className="font-display text-4xl font-bold text-foreground">{event.price}</span>
                    </div>
                  ) : (
                    <span className="font-display text-4xl font-bold text-primary">Free</span>
                  )}
                  <p className="text-muted-foreground mt-1">per person</p>
                </div>

                {/* Spots */}
                <div className="py-4 border-b border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-muted-foreground">Spots available</span>
                    <span className={`font-semibold ${isSoldOut ? 'text-destructive' : 'text-foreground'}`}>
                      {isSoldOut ? 'Sold Out' : `${spotsLeft} left`}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isSoldOut ? 'bg-destructive' : 'bg-primary'}`}
                      style={{ width: `${Math.min(((registrationCount || 0) / event.capacity) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Registration Button */}
                <div className="pt-6">
                  {isRegistered ? (
                    <div className="text-center">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                        <CheckCircle className="w-8 h-8 text-primary" />
                      </div>
                      <p className="font-semibold text-foreground mb-1">You're registered!</p>
                      <p className="text-sm text-muted-foreground mb-4">Check your ticket in My Registrations</p>
                      <Link to="/my-registrations">
                        <Button variant="outline" className="w-full">
                          View My Ticket
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                      <DialogTrigger asChild>
                        <Button
                          className="w-full gradient-primary border-0"
                          size="lg"
                          disabled={isSoldOut}
                        >
                          {isSoldOut ? 'Sold Out' : 'Register Now'}
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Register for {event.title}</DialogTitle>
                          <DialogDescription>
                            Fill in your details to complete registration.
                          </DialogDescription>
                        </DialogHeader>
                        
                        {!user ? (
                          <div className="text-center py-4">
                            <p className="text-muted-foreground mb-4">Please sign in to register for this event.</p>
                            <Link to="/auth">
                              <Button className="gradient-primary border-0">Sign In</Button>
                            </Link>
                          </div>
                        ) : (
                          <form onSubmit={form.handleSubmit(handleRegister)} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                            <div>
                              <Label htmlFor="attendeeName">Full Name</Label>
                              <Input
                                id="attendeeName"
                                {...form.register('attendeeName')}
                                className="mt-1.5"
                              />
                              {form.formState.errors.attendeeName && (
                                <p className="text-sm text-destructive mt-1">{form.formState.errors.attendeeName.message}</p>
                              )}
                            </div>

                            <div>
                              <Label htmlFor="attendeeEmail">Email</Label>
                              <Input
                                id="attendeeEmail"
                                type="email"
                                {...form.register('attendeeEmail')}
                                className="mt-1.5"
                              />
                              {form.formState.errors.attendeeEmail && (
                                <p className="text-sm text-destructive mt-1">{form.formState.errors.attendeeEmail.message}</p>
                              )}
                            </div>

                            <div>
                              <Label htmlFor="enrollmentNumber">Roll/Enrollment Number</Label>
                              <Input
                                id="enrollmentNumber"
                                placeholder="e.g., 25A21011"
                                {...form.register('enrollmentNumber')}
                                className="mt-1.5"
                              />
                              {form.formState.errors.enrollmentNumber && (
                                <p className="text-sm text-destructive mt-1">{form.formState.errors.enrollmentNumber.message}</p>
                              )}
                              <p className="text-xs text-muted-foreground mt-1">Format: 25X21011 (Year + Letter + 5 digits)</p>
                            </div>

                            {/* Registration Questions */}
                            {questions && questions.length > 0 && (
                              <div className="pt-4 border-t border-border space-y-4">
                                <h4 className="font-medium text-foreground">Additional Information</h4>
                                {questions.map((q) => (
                                  <div key={q.id}>
                                    <Label className="flex items-center gap-1">
                                      {q.question}
                                      {q.is_required && <span className="text-destructive">*</span>}
                                    </Label>
                                    
                                    {q.question_type === 'text' && (
                                      <Input
                                        value={questionAnswers[q.id] || ''}
                                        onChange={(e) => setQuestionAnswers({ ...questionAnswers, [q.id]: e.target.value })}
                                        className="mt-1.5"
                                        required={q.is_required}
                                      />
                                    )}
                                    
                                    {q.question_type === 'textarea' && (
                                      <Textarea
                                        value={questionAnswers[q.id] || ''}
                                        onChange={(e) => setQuestionAnswers({ ...questionAnswers, [q.id]: e.target.value })}
                                        className="mt-1.5"
                                        required={q.is_required}
                                      />
                                    )}
                                    
                                    {q.question_type === 'select' && (
                                      <Select
                                        value={questionAnswers[q.id] || ''}
                                        onValueChange={(value) => setQuestionAnswers({ ...questionAnswers, [q.id]: value })}
                                      >
                                        <SelectTrigger className="mt-1.5">
                                          <SelectValue placeholder="Select an option" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {q.options.map((opt) => (
                                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                    
                                    {q.question_type === 'radio' && (
                                      <RadioGroup
                                        value={questionAnswers[q.id] || ''}
                                        onValueChange={(value) => setQuestionAnswers({ ...questionAnswers, [q.id]: value })}
                                        className="mt-2"
                                      >
                                        {q.options.map((opt) => (
                                          <div key={opt} className="flex items-center gap-2">
                                            <RadioGroupItem value={opt} id={`${q.id}-${opt}`} />
                                            <Label htmlFor={`${q.id}-${opt}`} className="font-normal">{opt}</Label>
                                          </div>
                                        ))}
                                      </RadioGroup>
                                    )}
                                    
                                    {q.question_type === 'checkbox' && (
                                      <div className="mt-2 space-y-2">
                                        {q.options.map((opt) => {
                                          const current = questionAnswers[q.id] || '';
                                          const values = current ? current.split(',') : [];
                                          const isChecked = values.includes(opt);
                                          
                                          return (
                                            <div key={opt} className="flex items-center gap-2">
                                              <Checkbox
                                                id={`${q.id}-${opt}`}
                                                checked={isChecked}
                                                onCheckedChange={(checked) => {
                                                  if (checked) {
                                                    setQuestionAnswers({ ...questionAnswers, [q.id]: [...values, opt].join(',') });
                                                  } else {
                                                    setQuestionAnswers({ ...questionAnswers, [q.id]: values.filter(v => v !== opt).join(',') });
                                                  }
                                                }}
                                              />
                                              <Label htmlFor={`${q.id}-${opt}`} className="font-normal">{opt}</Label>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Payment Info for Paid Events */}
                            {event.price > 0 && (
                              <div className="pt-4 border-t border-border space-y-4">
                                <div className="bg-primary/5 rounded-xl p-4 border border-primary/20">
                                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                                    <CreditCard className="w-5 h-5 text-primary" />
                                    Secure Payment
                                  </h3>
                                  <p className="text-sm text-muted-foreground mb-3">
                                    Pay securely via Razorpay using:
                                  </p>
                                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                                    <div className="flex items-center gap-1.5">
                                      <Check className="w-3.5 h-3.5 text-primary" />
                                      UPI (GPay, PhonePe, Paytm)
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <Check className="w-3.5 h-3.5 text-primary" />
                                      Debit/Credit Cards
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <Check className="w-3.5 h-3.5 text-primary" />
                                      Net Banking
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <Check className="w-3.5 h-3.5 text-primary" />
                                      Wallets
                                    </div>
                                  </div>
                                </div>

                                {/* Coupon Code Input */}
                                <div>
                                  <Label className="flex items-center gap-2">
                                    <Tag className="w-4 h-4" />
                                    Have a coupon code?
                                  </Label>
                                  {appliedCoupon ? (
                                    <div className="mt-2 flex items-center justify-between bg-green-500/10 border border-green-500/30 rounded-lg px-3 py-2">
                                      <div className="flex items-center gap-2">
                                        <Check className="w-4 h-4 text-green-500" />
                                        <span className="font-medium text-green-600">{appliedCoupon.code}</span>
                                        <span className="text-sm text-muted-foreground">(-₹{appliedCoupon.discount})</span>
                                      </div>
                                      <Button 
                                        type="button" 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={handleRemoveCoupon}
                                        className="text-muted-foreground hover:text-foreground"
                                      >
                                        Remove
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="mt-1.5 flex gap-2">
                                      <Input
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                        placeholder="Enter coupon code"
                                        className="flex-1"
                                      />
                                      <Button 
                                        type="button" 
                                        variant="outline" 
                                        onClick={handleApplyCoupon}
                                        disabled={!couponCode.trim() || isValidatingCoupon}
                                      >
                                        {isValidatingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="flex items-center justify-between pt-4 border-t border-border">
                              <div>
                                <p className="text-sm text-muted-foreground">Total Amount</p>
                                <div className="flex items-center gap-2">
                                  {event.price > 0 ? (
                                    <>
                                      {appliedCoupon && (
                                        <span className="text-sm text-muted-foreground line-through flex items-center">
                                          <IndianRupee className="w-3 h-3" />
                                          {event.price}
                                        </span>
                                      )}
                                      <p className="font-semibold text-foreground flex items-center gap-1">
                                        <IndianRupee className="w-4 h-4" />
                                        {appliedCoupon ? appliedCoupon.finalAmount : event.price}
                                      </p>
                                    </>
                                  ) : (
                                    <p className="font-semibold text-foreground">Free</p>
                                  )}
                                </div>
                              </div>
                              <Button 
                                type="submit" 
                                className="gradient-primary border-0" 
                                disabled={isRegistering || isPaymentProcessing || isPaymentLoading}
                              >
                                {isRegistering || isPaymentProcessing || isPaymentLoading ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    {event.price > 0 ? 'Processing...' : 'Registering...'}
                                  </>
                                ) : (
                                  (event.price > 0 && (!appliedCoupon || appliedCoupon.finalAmount > 0)) ? 'Pay & Register' : 'Confirm Registration'
                                )}
                              </Button>
                            </div>
                          </form>
                        )}
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
