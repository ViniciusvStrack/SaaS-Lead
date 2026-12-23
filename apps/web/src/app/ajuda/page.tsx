import { PublicBar, LegalLinks } from "../identity";
import Questions from "./questions";

export const metadata = { title: "Central de ajuda | Vitracy" };
export default function Help() {
  return <><PublicBar /><main className="vt-copy">
    <p>SUPORTE VITRACY</p><h1>Como podemos ajudar?</h1>
    <Questions /><LegalLinks /></main></>;
}
