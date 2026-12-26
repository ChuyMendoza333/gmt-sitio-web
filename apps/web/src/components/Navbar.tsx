import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { GMT_LOGO_URL } from '@gmt/content';

interface NavbarProps {
  brandName: string;
  quoteItemCount: number;
}

const NAV_LINKS = [
  { to: '/servicios', label: 'Servicios' },
  { to: '/proyectos', label: 'Proyectos' },
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/galeria', label: 'Galería' },
  { to: '/nosotros', label: 'Nosotros' },
  { to: '/contacto', label: 'Contacto' },
];

export function Navbar({ brandName, quoteItemCount }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, scrollTop / docHeight)));
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    return () => window.removeEventListener('scroll', updateProgress);
  }, [location.pathname]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#1E3249] bg-[#07111C]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group inline-flex cursor-pointer items-center gap-2.5 whitespace-nowrap shrink-0 text-left font-['Manrope'] text-[16px] font-bold tracking-tight text-[#F1F5F9] transition-colors hover:text-[#38BDF8]"
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded transition-transform duration-300 group-hover:rotate-[18deg]">
            <img
              src={GMT_LOGO_URL}
              alt="General de Maquinaria Tecnoindustrial"
              className="h-full w-full scale-[1.28] object-cover object-[50%_20%] brightness-0 invert"
            />
          </span>
          <span>{brandName}</span>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-6 text-sm font-medium text-[#CBD5E1] lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 border-b py-1 transition-colors ${
                  isActive
                    ? 'border-[#38BDF8] font-semibold text-[#38BDF8]'
                    : 'border-transparent hover:border-[#38BDF8] hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/cotizador"
            className="inline-flex cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#0369A1] sm:px-4"
          >
            {quoteItemCount > 0 ? `Cotizar (${quoteItemCount})` : 'Cotizar'}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#1E3249] text-[#F1F5F9] transition-colors hover:bg-[#0D1B2A] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div className="h-[1.5px] w-full overflow-hidden bg-transparent">
        <div
          className="h-full w-full origin-left bg-[#38BDF8]/70 transition-transform duration-100 ease-out"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {mobileOpen && (
        <div className="animate-modal-in border-t border-[#1E3249] bg-[#0A1624] px-5 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Menú móvil">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex min-h-[44px] w-full items-center border-b border-[#1E3249]/60 text-sm font-medium ${
                  isActive ? 'text-[#38BDF8]' : 'text-[#E2E8F0] hover:text-[#38BDF8]'
                }`
              }
            >
              Inicio
            </NavLink>
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `flex min-h-[44px] w-full items-center border-b border-[#1E3249]/60 text-sm font-medium ${
                    isActive ? 'text-[#38BDF8]' : 'text-[#E2E8F0] hover:text-[#38BDF8]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <Link
              to="/cotizador"
              className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
            >
              {quoteItemCount > 0 ? `Ir al cotizador (${quoteItemCount})` : 'Solicitar cotización'}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
