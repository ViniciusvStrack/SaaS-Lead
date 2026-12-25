import {createDatabaseClient} from "../dist/index.js";
import {report} from "./analysis-cost.mjs";

let db;
try {
  db=createDatabaseClient(process.env.DATABASE_URL);
  const rates=JSON.parse(process.env.ANALYSIS_RATES_BRL??"[]");
  const [, ,organizationId,month]=process.argv;
  console.log(JSON.stringify(await report(db,organizationId,month,rates,
    process.env.NET_RECEIPTS_BRL,process.env.OTHER_VARIABLE_BRL),null,2));
} catch {
  console.error("Relatório indisponível. Verifique banco, identificador, mês e tarifas conforme docs/runbooks/analysis-cost.md.");
  process.exitCode=1;
} finally { await db?.$disconnect(); }
