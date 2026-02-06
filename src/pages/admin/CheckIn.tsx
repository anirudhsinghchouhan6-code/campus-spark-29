import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { QrCode, CheckCircle, XCircle, Camera, Search, RefreshCw, Clock, Users } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import { format } from 'date-fns';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useIsAdmin } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';
import { useCheckInByTicketCode, useRecentCheckIns, CheckInResult } from '@/hooks/useCheckIn';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminCheckIn() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: isAdmin, isLoading: roleLoading } = useIsAdmin();
  const { mutate: checkIn, isPending } = useCheckInByTicketCode();
  const { data: recentCheckIns, isLoading: checkInsLoading } = useRecentCheckIns(15);
  
  const [manualCode, setManualCode] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [lastResult, setLastResult] = useState<CheckInResult | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerRef = useRef<HTMLDivElement>(null);
  const lastScannedRef = useRef<string>('');
  const scanCooldownRef = useRef<number>(0);

  const handleCheckIn = useCallback((ticketCode: string) => {
    const code = ticketCode.trim();
    if (!code || isPending) return;

    // Prevent rapid re-scans of the same ticket
    const now = Date.now();
    if (code === lastScannedRef.current && now - scanCooldownRef.current < 5000) return;
    lastScannedRef.current = code;
    scanCooldownRef.current = now;
    
    checkIn(code, {
      onSuccess: (result) => {
        setLastResult(result);
        setManualCode('');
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
          <Skeleton className="h-32 bg-white/5" />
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
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-accent/20">
              <Search className="w-5 h-5 text-accent" />
            </div>
            <h3 className="text-lg font-semibold text-white">Manual Entry</h3>
          </div>

          <div className="flex gap-3">
            <Input
              placeholder="Enter ticket code (e.g., ITM-ABC12345)"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && handleCheckIn(manualCode)}
              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
            />
            <Button 
              onClick={() => handleCheckIn(manualCode)}
              disabled={!manualCode.trim() || isPending}
            >
              {isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Check In'}
            </Button>
          </div>
        </motion.div>

        {/* Result Section */}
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

            <Button 
              variant="ghost" 
              onClick={() => setLastResult(null)}
              className="mt-4 text-white/60 hover:text-white"
            >
              Clear Result
            </Button>
          </motion.div>
        )}

        {/* Recent Check-ins Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/20">
                <Clock className="w-5 h-5 text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-white">Recent Check-ins</h3>
            </div>
            <div className="flex items-center gap-2 text-white/50 text-sm">
              <Users className="w-4 h-4" />
              <span>{recentCheckIns?.length || 0} recent</span>
            </div>
          </div>

          {checkInsLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 bg-white/5" />
              ))}
            </div>
          ) : !recentCheckIns?.length ? (
            <div className="text-center py-8 text-white/50">
              <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No check-ins yet today</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
              {recentCheckIns.map((checkIn, index) => (
                <motion.div
                  key={checkIn.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-4 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">{checkIn.attendee_name}</p>
                    <p className="text-white/50 text-sm truncate">{checkIn.event_title}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-white/70 text-sm font-mono">{checkIn.ticket_code}</p>
                    <p className="text-white/40 text-xs">
                      {checkIn.checked_in_at && format(new Date(checkIn.checked_in_at), 'h:mm a')}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </AdminLayout>
  );
}
