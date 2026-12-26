import { Link } from 'react-router-dom';
import { GMT_LOGO_URL } from '@gmt/content';
import type { CompanyInfo } from '@gmt/core';

interface FooterProps {
  company: CompanyInfo;
}

export function Footer({ company }: FooterProps) {
  return (
    <footer className="no-print border-t border-[#1E3249] bg-[#060D16] py-14">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-block">
              <img
                src={GMT_LOGO_URL}
                alt="General de Maquinaria Tecnoindustrial"
                className="mb-4 h-28 w-auto object-contain brightness-0 invert opacity-95"
              />
            </Link>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#CBD5E1]">
              {company.legalName}. {company.tagline}
            </p>
            <p className="mt-4 text-xs text-[#94A3B8]">{company.schedule}</p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold text-[#F1F5F9]">Secciones</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              <li>
                <Link to="/servicios" className="transition-colors hover:text-[#38BDF8]">
                  Servicios
                </Link>
              </li>
              <li>
                <Link to="/proyectos" className="transition-colors hover:text-[#38BDF8]">
                  Proyectos
                </Link>
              </li>
              <li>
                <Link to="/catalogo" className="transition-colors hover:text-[#38BDF8]">
                  Catálogo
                </Link>
              </li>
              <li>
                <Link to="/galeria" className="transition-colors hover:text-[#38BDF8]">
                  Galería
                </Link>
              </li>
              <li>
                <Link to="/nosotros" className="transition-colors hover:text-[#38BDF8]">
                  Nosotros
                </Link>
              </li>
              <li>
                <Link to="/cotizador" className="transition-colors hover:text-[#38BDF8]">
                  Cotizador
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold text-[#F1F5F9]">Contacto</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              <li>
                <a href={`mailto:${company.email}`} className="transition-colors hover:text-[#38BDF8]">
                  {company.email}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${company.phone.replace(/[^\d+]/g, '')}`}
                  className="transition-colors hover:text-[#38BDF8]"
                >
                  {company.phone}
                </a>
              </li>
              <li>
                {company.city}, {company.country}
              </li>
              <li>
                <Link to="/contacto" className="text-[#CBD5E1] transition-colors hover:text-[#38BDF8]">
                  Página de contacto
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#1E3249] pt-6 text-xs text-[#94A3B8] sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {company.legalName}. Todos los derechos reservados.
          </p>
          <p className="text-[#64748B]">{company.city}</p>
        </div>
      </div>
    </footer>
  );
}
