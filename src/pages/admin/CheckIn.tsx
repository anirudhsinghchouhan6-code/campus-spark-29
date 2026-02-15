import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { QrCode, CheckCircle, XCircle, Camera, TicketCheck, Search, BarChart3 } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useIsAdmin } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';
import { useCheckInByTicketCode, useRecentCheckIns, useCheckInCountsByEvent, CheckInResult } from '@/hooks/useCheckIn';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminCheckIn() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: isAdmin, isLoading: roleLoading } = useIsAdmin();
  const { mutate: checkIn, isPending } = useCheckInByTicketCode();
  const { data: recentCheckIns } = useRecentCheckIns(10);
  const { data: eventCounts } = useCheckInCountsByEvent();
  
  const [isScanning, setIsScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [lastResult, setLastResult] = useState<CheckInResult | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerRef = useRef<HTMLDivElement>(null);
  const lastScannedRef = useRef<string>('');
  const scanCooldownRef = useRef<number>(0);

  const handleCheckIn = useCallback((ticketCode: string) => {
    const code = ticketCode.trim();
    if (!code || isPending) return;

    const now = Date.now();
    if (code === lastScannedRef.current && now - scanCooldownRef.current < 5000) return;
    lastScannedRef.current = code;
    scanCooldownRef.current = now;
    
    checkIn(code, {
      onSuccess: (result) => {
        setLastResult(result);
        if (result.success) {
          setSessionCount((c) => c + 1);
        }
      },
    });
  }, [checkIn, isPending]);

  const startScanner = useCallback(async () => {
    if (!scannerContainerRef.current || scannerRef.current) return;

    try {
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;
      
      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          handleCheckIn(decodedText);
        },
        () => {}
      );
      
      setIsScanning(true);
    } catch (error) {
      console.error('Failed to start scanner:', error);
      setIsScanning(false);
    }
  }, [handleCheckIn]);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (error) {
        console.error('Failed to stop scanner:', error);
      }
    }
    setIsScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [stopScanner]);

  if (authLoading || roleLoading) {
    return (
      <AdminLayout title="Check-In">
        <div className="space-y-6">
          <Skeleton className="h-64 bg-white/5" />
        </div>
      </AdminLayout>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <AdminLayout title="Check-In Scanner">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Scanner Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary/20">
              <QrCode className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-white">QR Code Scanner</h3>
          </div>

          <div 
            id="qr-reader" 
            ref={scannerContainerRef}
            className={`w-full aspect-square max-w-[300px] mx-auto rounded-xl overflow-hidden bg-black/20 ${!isScanning ? 'flex items-center justify-center' : ''}`}
          >
            {!isScanning && (
              <Camera className="w-16 h-16 text-white/30" />
            )}
          </div>

          <div className="mt-6 flex gap-3 justify-center">
            {!isScanning ? (
              <Button onClick={startScanner} className="gap-2">
                <Camera className="w-4 h-4" />
                Start Scanner
              </Button>
            ) : (
              <Button onClick={stopScanner} variant="outline" className="gap-2">
                <XCircle className="w-4 h-4" />
                Stop Scanner
              </Button>
            )}
          </div>
        </motion.div>

        {/* Manual Entry Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/20">
              <Search className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-white">Manual Ticket Entry</h3>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (manualCode.trim()) {
                handleCheckIn(manualCode.trim());
                setManualCode('');
              }
            }}
            className="flex gap-3"
          >
            <Input
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Enter ticket code (e.g. ITM-XXXXXXXX)"
              className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-white/40"
            />
            <Button type="submit" disabled={isPending || !manualCode.trim()} className="gap-2">
              <TicketCheck className="w-4 h-4" />
              Check In
            </Button>
          </form>
        </motion.div>

        {/* Session Counter */}
        <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 border border-white/10">
          <div className="p-2 rounded-lg bg-accent/20">
            <TicketCheck className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-white/50 text-sm">Session Check-ins</p>
            <p className="text-white text-2xl font-bold">{sessionCount}</p>
          </div>
        </div>

        {/* Per-Event Check-In Stats */}
        {eventCounts && eventCounts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-primary/20">
                <BarChart3 className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-white">Check-Ins by Event</h3>
            </div>
            <div className="space-y-3">
              {eventCounts.map((ev) => {
                const pct = ev.total > 0 ? Math.round((ev.checkedIn / ev.total) * 100) : 0;
                return (
                  <div key={ev.id} className="p-3 rounded-xl bg-white/5 border border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-white font-medium truncate">{ev.title}</p>
                      <span className="text-white/70 text-sm shrink-0 ml-2">
                        {ev.checkedIn}/{ev.total}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-white/40 text-xs mt-1">{pct}% checked in</p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}


        {lastResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-2xl border p-6 ${
              lastResult.success 
                ? 'bg-green-500/10 border-green-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}
          >
            <div className="flex items-center gap-3 mb-4">
              {lastResult.success ? (
                <CheckCircle className="w-8 h-8 text-green-400" />
              ) : (
                <XCircle className="w-8 h-8 text-red-400" />
              )}
              <h3 className={`text-lg font-semibold ${lastResult.success ? 'text-green-400' : 'text-red-400'}`}>
                {lastResult.success ? 'Check-In Successful!' : 'Check-In Failed'}
              </h3>
            </div>

            {lastResult.registration && (
              <div className="space-y-2 text-white/80">
                <p><span className="text-white/50">Name:</span> {lastResult.registration.attendee_name}</p>
                <p><span className="text-white/50">Email:</span> {lastResult.registration.attendee_email}</p>
                <p><span className="text-white/50">Event:</span> {lastResult.registration.event_title}</p>
                <p><span className="text-white/50">Ticket:</span> {lastResult.registration.ticket_code}</p>
                {lastResult.registration.checked_in_at && (
                  <p><span className="text-white/50">Checked in at:</span> {new Date(lastResult.registration.checked_in_at).toLocaleString()}</p>
                )}
              </div>
            )}

            {lastResult.error && !lastResult.registration && (
              <p className="text-red-300">{lastResult.error}</p>
            )}
          </motion.div>
        )}
        {/* Recent Check-Ins */}
        {recentCheckIns && recentCheckIns.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-primary/20">
                <TicketCheck className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-white">Recent Check-Ins</h3>
            </div>
            <div className="space-y-3">
              {recentCheckIns.map((ci) => (
                <div
                  key={ci.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5"
                >
                  <div className="min-w-0">
                    <p className="text-white font-medium truncate">{ci.attendee_name}</p>
                    <p className="text-white/50 text-sm truncate">{ci.event_title}</p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <p className="text-white/50 text-xs">
                      {ci.checked_in_at ? new Date(ci.checked_in_at).toLocaleTimeString() : '—'}
                    </p>
                    <p className="text-white/30 text-xs font-mono">{ci.ticket_code}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </AdminLayout>
  );
}
