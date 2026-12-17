import TemplateManager from '@/components/TemplateManager';

export default function TemplatesPage() {
  return (
    <div className="min-h-screen bg-black p-8">
      <h1 className="text-3xl font-bold text-white mb-8">Gestión de Plantillas</h1>
      <TemplateManager />
    </div>
  );
}
