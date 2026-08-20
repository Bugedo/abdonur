import Image from 'next/image';
import { supabase } from '@/lib/supabaseClient';
import { Branch } from '@/types';
import BranchCard from '@/components/ui/BranchCard';

export const revalidate = 60;

const branchDisplayConfig = [
  { slug: 'san-vicente', label: 'San Vicente' },
  { slug: 'alta-cordoba', label: 'Alta Córdoba' },
  { slug: 'nueva-cordoba', label: 'Nueva Córdoba' },
  { slug: 'alberdi', label: 'Alberdi' },
  { slug: 'marques', label: 'Marques' },
  { slug: 'pueyrredon', label: 'Pueyrredón' },
] as const;

async function getBranches(): Promise<Branch[]> {
  const { data, error } = await supabase
    .from('branches')
    .select('*')
    .eq('is_active', true)
    .order('name');

  if (error) {
    console.error('Error fetching branches:', error.message);
    return [];
  }

  return data ?? [];
}

export default async function HomePage() {
  const branches = await getBranches();
  const orderedBranches = branchDisplayConfig.flatMap((config) => {
    const branch = branches.find((item) => item.slug === config.slug);
    return branch ? [{ branch, displayName: config.label }] : [];
  });

  return (
    <section>
      {/* Hero photo banner */}
      <div className="relative h-[300px] w-full overflow-hidden sm:h-[420px] md:h-[480px]">
        <Image
          src="/images/familia/familia-abdonur.jpeg"
          alt="Familia Abdonur preparando empanadas árabes"
          fill
          priority
          className="object-cover object-[50%_18%]"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/35 to-surface-900" />
      </div>

      {/* Headline */}
      <div className="-mt-2 flex flex-col items-center gap-2.5 px-6 text-center sm:gap-3">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-metallic-300 sm:text-xs sm:tracking-[0.32em]">
          Empanadas Árabes
        </p>
        <h1 className="font-display text-[34px] font-semibold text-white sm:text-5xl md:text-6xl">Abdonur</h1>
        <p className="text-sm font-semibold italic text-metallic-300 sm:text-base">Lejos... la mejor!!!</p>
        <p className="max-w-xs text-[13px] leading-relaxed text-stone-200/90 sm:max-w-md sm:text-sm">
          Más de 30 años de tradición familiar. La receta de la abuela Juana, hecha a mano desde 1991 en San
          Vicente.
        </p>
        <a
          href="#sucursales"
          className="mt-2 flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] bg-brand-500 px-8 text-[15px] font-bold text-white shadow-[0_6px_18px_rgba(192,32,38,0.28)] transition-all duration-150 hover:-translate-y-px hover:bg-brand-400 hover:shadow-[0_10px_26px_rgba(192,32,38,0.4)] active:translate-y-0 active:bg-brand-600 active:shadow-[0_4px_12px_rgba(192,32,38,0.3)] sm:w-auto"
        >
          Elegí tu sucursal
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
        </a>
      </div>

      {/* Branch list */}
      <div id="sucursales" className="mx-auto flex max-w-2xl scroll-mt-6 flex-col gap-3.5 px-5 pb-11 pt-10">
        <div className="mb-1 flex items-center gap-3">
          <div className="h-px flex-1 bg-surface-600" />
          <h2 className="whitespace-nowrap font-display text-[15px] font-semibold text-white sm:text-lg">
            Elegí tu sucursal
          </h2>
          <div className="h-px flex-1 bg-surface-600" />
        </div>

        {orderedBranches.length > 0 ? (
          orderedBranches.map(({ branch, displayName }) => (
            <BranchCard key={branch.id} branch={branch} displayName={displayName} />
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-metallic-500/35 bg-surface-800/90 p-12 text-center text-stone-500">
            <p>No hay sucursales disponibles en este momento.</p>
          </div>
        )}
      </div>
    </section>
  );
}
