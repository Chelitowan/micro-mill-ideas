import { WA_NUMBER } from '../config';

export function Footer({ onAdminOpen }) {
  return (
    <footer>
      <div className="brand">
        <span className="brandWords">
          <span className="mill">M.I.L.L.</span>
          <span className="ideas">IDEAS</span>
        </span>
      </div>
      <p>Tu idea, lo hacemos REAL.</p>
      <a href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer">
        Hacé clic acá para escribirnos
      </a>
      <small className="footerMeta">
        <button
          type="button"
          className="footerAdminTrigger"
          onClick={onAdminOpen}
          aria-label="Abrir administración"
        >
          © M.I.L.L. Ideas · Estampados personalizados
        </button>
        <span className="footerCredit">Hecho por Chelitowan con amor 🫶</span>
      </small>
    </footer>
  );
}
