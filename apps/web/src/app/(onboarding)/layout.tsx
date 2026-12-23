import { PublicBar } from "../identity";
export default function Setup({children}: {children: React.ReactNode}) {
  return <div className="vt-work"><PublicBar />{children}</div>;
}
