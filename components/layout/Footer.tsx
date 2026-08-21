export default function Footer() {
  return (
    <footer className="mt-auto border-t border-metallic-500/30 bg-surface-900/95 shadow-[0_-8px_32px_rgba(0,0,0,0.35)] backdrop-blur-sm">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-4 py-10 sm:flex-row sm:items-stretch sm:justify-center">
        {/* Wholesale / franchise */}
        <div className="w-full rounded-xl border border-metallic-500/25 bg-surface-800/60 p-5 sm:max-w-sm">
          <p className="font-display text-sm font-semibold tracking-wide text-metallic-300">
            Venta por mayor y franquicias
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
            ¿Querés vender Abdonur al por mayor o abrir tu propia franquicia? Escribinos.
          </p>
          <a
            href="tel:+543513224810"
            className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-white transition-colors hover:text-metallic-300"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-metallic-400">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            351 322 4810
          </a>
        </div>

        {/* Social */}
        <div className="w-full rounded-xl border border-metallic-500/25 bg-surface-800/60 p-5 sm:max-w-sm">
          <p className="font-display text-sm font-semibold tracking-wide text-metallic-300">Seguinos</p>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
            Novedades, promos y el detrás de escena de la cocina.
          </p>
          <a
            href="https://www.instagram.com/abdonurempanadasarabes/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-white transition-colors hover:text-metallic-300"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-metallic-400">
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
            @abdonurempanadasarabes
          </a>
        </div>
      </div>

      <div className="border-t border-surface-700">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-4 py-5 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-xs text-stone-500">© {new Date().getFullYear()} Abdonur. Todos los derechos reservados.</p>
          <a
            href="https://developingbridges.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-stone-600 transition-colors hover:text-metallic-400"
          >
            Powered by <span className="font-semibold">Developing Bridges</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
