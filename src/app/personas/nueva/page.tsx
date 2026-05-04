import { PersonaForm } from '@/components/personas/PersonaForm';

export default function NuevaPersonaPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Nueva persona</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Creá un perfil sintético para usability testing
        </p>
      </div>
      <PersonaForm />
    </div>
  );
}
