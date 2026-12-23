import { Identity, LegalLinks } from "../identity";
import "./login/login.css";

export default function Access({ children }: { children: React.ReactNode }) {
  return <div className="vt-access">
    <aside><Identity /><div><p>INTELIGÊNCIA COMERCIAL</p>
      <h2>Quem precisa de <em>retorno</em> hoje?</h2>
      <p>Encontre propostas em aberto e veja o que ficou combinado com cada cliente.</p>
    </div><LegalLinks /></aside>
    <div className="vt-form">{children}<LegalLinks /></div>
  </div>;
}
