import { Download, Share } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../ui/Button';
import { Card, SectionTitle } from '../../ui/Controls';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function AboutSection() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isStandalone);
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  return (
    <>
      {!installed && (
        <>
          <SectionTitle>App installieren</SectionTitle>
          <Card className="space-y-3 p-4 text-sm">
            {installEvent ? (
              <Button
                variant="primary"
                className="w-full"
                icon={<Download size={18} />}
                onClick={async () => {
                  await installEvent.prompt();
                  setInstallEvent(null);
                }}
              >
                Packwise installieren
              </Button>
            ) : ios ? (
              <p>
                In Safari unten auf <Share size={15} className="inline align-text-bottom" /> <strong>Teilen</strong> tippen, dann <strong>«Zum Home-Bildschirm»</strong>.
              </p>
            ) : (
              <p>Im Browser-Menü «App installieren» bzw. «Zum Startbildschirm hinzufügen» wählen.</p>
            )}
            <p className="text-xs text-muted">Installiert startet Packwise wie eine App, funktioniert offline, und die Daten sind besser vor dem Löschen geschützt.</p>
          </Card>
        </>
      )}

      <SectionTitle>Über Packwise</SectionTitle>
      <Card className="space-y-2 p-4 text-sm text-muted">
        <p>Version {__APP_VERSION__} · Alle Daten bleiben auf diesem Gerät – kein Konto, kein Server.</p>
        <p>Datenquellen (ohne Schlüssel, nur beim Laden online):</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Ortssuche & Wetter: <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0)
          </li>
          <li>
            Wechselkurse: <a className="underline" href="https://frankfurter.dev/" target="_blank" rel="noreferrer">Frankfurter</a> – Referenzkurse der EZB
          </li>
          <li>
            Steckertypen: <a className="underline" href="https://www.iec.ch/world-plugs" target="_blank" rel="noreferrer">IEC World Plugs</a>
          </li>
          <li>
            Landeswährungen: <a className="underline" href="https://github.com/thiagodp/country-to-currency" target="_blank" rel="noreferrer">country-to-currency</a>
          </li>
        </ul>
      </Card>
    </>
  );
}
