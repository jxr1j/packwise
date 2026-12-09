import { Card, SectionTitle } from '../../ui/Controls';

export function AboutSection() {
  return (
    <>
      <SectionTitle>Über Packwise</SectionTitle>
      <Card className="space-y-1 p-4 text-sm text-muted">
        <p>
          Version {__APP_VERSION__} · Daten bleiben auf diesem Gerät (kein Konto, kein Server).
        </p>
      </Card>
    </>
  );
}
