import NuevaSesionForm from './_form';

interface Props {
  searchParams: Promise<{ persona_id?: string }>;
}

export default async function NuevaSesionPage({ searchParams }: Props) {
  const { persona_id } = await searchParams;

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Nueva sesión</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Configurá la sesión de testing sintético
        </p>
      </div>
      <NuevaSesionForm preselectedPersonaId={persona_id} />
    </div>
  );
}
