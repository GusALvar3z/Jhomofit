import SecurityPanel from '@/components/SecurityPanel';

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-black p-8">
      <h1 className="text-3xl font-bold text-white mb-8">Configuración del Sistema</h1>
      <SecurityPanel />
    </div>
  );
}
