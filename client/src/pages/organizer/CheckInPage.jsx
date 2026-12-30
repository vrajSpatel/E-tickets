import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Scanner } from '@yudiel/react-qr-scanner';
import { api } from '../../api.js';
import { useApi } from '../../hooks/useApi.js';
import Button from '../../components/Button.jsx';
import TextField from '../../components/TextField.jsx';
import Alert from '../../components/Alert.jsx';
import Loading from '../../components/Loading.jsx';
import CheckInResult from '../../components/CheckInResult.jsx';

// Browsers only allow the camera on HTTPS pages or on localhost.
const INSECURE_MESSAGE =
  'The camera only works over HTTPS or on localhost. Type the ticket code below instead.';

const cameraMessages = {
  'permission-denied': 'Camera access was blocked. Allow it in your browser settings, or type the code below.',
  'no-camera': 'No camera was found on this device. Type the ticket code below.',
  'in-use': 'The camera is being used by another app. Close it and reload, or type the code below.',
  'insecure-context': INSECURE_MESSAGE,
};

// The door scanner: camera (with manual entry as a fallback) and a big result.
export default function CheckInPage() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/organizer/events/${id}`);
  const [outcome, setOutcome] = useState(null);
  const [checking, setChecking] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [cameraError, setCameraError] = useState(window.isSecureContext ? '' : INSECURE_MESSAGE);
  const [manualCode, setManualCode] = useState('');

  async function checkIn(code) {
    if (checking) return; // ignore extra scans while one is being checked
    setChecking(true);
    setRequestError('');
    setOutcome(null); // never leave the last person's result up while checking the next
    try {
      const response = await api.post('/organizer/checkin', { eventId: id, code });
      setOutcome(response);
      setManualCode('');
      // A short buzz for valid, a double buzz otherwise (phones that support it)
      navigator.vibrate?.(response.result === 'valid' ? 150 : [100, 80, 100]);
    } catch (err) {
      setRequestError(err.message);
    } finally {
      setChecking(false);
    }
  }

  function handleScan(detectedCodes) {
    const code = detectedCodes[0]?.rawValue;
    if (code) checkIn(code);
  }

  function handleCameraError(err) {
    setCameraError(cameraMessages[err.kind] || "Couldn't start the camera. Type the ticket code below.");
  }

  function handleManualSubmit(e) {
    e.preventDefault();
    checkIn(manualCode);
  }

  function scanNext() {
    setOutcome(null);
    setRequestError('');
  }

  if (loading) return <Loading />;
  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <Link to="/organizer" className="text-sm text-stone-600 hover:text-stone-900">
          ← My events
        </Link>
        {error.status === 404 ? <Alert>Event not found.</Alert> : <Alert onRetry={reload}>{error.message}</Alert>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <Link to={`/organizer/events/${id}`} className="text-sm text-stone-600 hover:text-stone-900">
        ← Dashboard
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Check-in</h1>
      <p className="truncate text-stone-600">{data.event.title}</p>

      <div className="mt-4 space-y-4">
        <Alert>{requestError}</Alert>

        {outcome && (
          <>
            <CheckInResult outcome={outcome} />
            <Button onClick={scanNext} className="w-full py-3 text-base">
              Scan next ticket
            </Button>
          </>
        )}

        {cameraError ? (
          <p className="rounded-lg border border-stone-200 bg-white p-4 text-sm text-stone-700">{cameraError}</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-stone-200 bg-stone-900">
            <Scanner
              onScan={handleScan}
              onError={handleCameraError}
              paused={outcome !== null || checking}
              formats={['qr_code']}
              constraints={{ facingMode: 'environment' }} // the back camera on phones
              sound={false}
            />
          </div>
        )}
        {!outcome && !cameraError && (
          <p className="text-center text-sm text-stone-500">Point the camera at a ticket's QR code.</p>
        )}

        <form onSubmit={handleManualSubmit} className="space-y-3 rounded-lg border border-stone-200 bg-white p-4">
          <TextField
            label="Or type the ticket code"
            name="code"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            required
            maxLength={200}
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <Button type="submit" variant="secondary" disabled={checking} className="w-full">
            {checking ? 'Checking…' : 'Check in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
