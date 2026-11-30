import { notFound } from 'next/navigation';
import Link from 'next/link';
import ConfirmClient from '@/components/confirm/ConfirmClient';
import { getOutOfStockProducts } from '@/lib/branchStock';
import { getCustomerFacingBranch } from '@/lib/branches';

interface ConfirmPageProps {
  params: Promise<{ id: string }>;
}

export default async function ConfirmPage({ params }: ConfirmPageProps) {
  const { id } = await params;
  const branch = await getCustomerFacingBranch(id);

  if (!branch) notFound();
  const outOfStock = await getOutOfStockProducts([branch.id]);

  return (
    <section className="mx-auto max-w-2xl py-8">
      {/* Back link */}
      <Link
        href={`/sucursal/${branch.slug}/menu`}
        className="inline-flex items-center gap-1 text-sm text-stone-500 transition-colors hover:text-metallic-400"
      >
        ← Volver al menú
      </Link>

      {/* Title */}
      <div className="mt-6">
        <h1 className="font-display text-3xl font-semibold tracking-wide text-white">Confirmar pedido</h1>
        <p className="mt-2 text-sm text-stone-400">{branch.name} — Últimos detalles</p>
      </div>

      {/* Interactive section */}
      <ConfirmClient branch={branch} outOfStock={outOfStock} />
    </section>
  );
}
