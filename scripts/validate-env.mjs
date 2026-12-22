#!/usr/bin/env node

const mode = process.argv[2] ?? "local";
const allowedModes = new Set(["local", "staging", "production"]);

if (!allowedModes.has(mode)) {
  console.error(`Invalid environment mode: ${mode}. Use local, staging, or production.`);
  process.exit(2);
}

const required = {
  local: ["NODE_ENV", "DATABASE_URL", "REDIS_URL", "META_GRAPH_API_VERSION", "META_APP_SECRET", "META_WEBHOOK_VERIFY_TOKEN", "MERCADOPAGO_ACCESS_TOKEN", "MERCADOPAGO_BACK_URL", "MERCADOPAGO_WEBHOOK_SECRET", "MERCADOPAGO_PLAN_IDS_JSON"],
  staging: ["NODE_ENV", "DATABASE_URL", "REDIS_URL", "META_GRAPH_API_VERSION", "META_APP_SECRET", "META_WEBHOOK_VERIFY_TOKEN", "MERCADOPAGO_ACCESS_TOKEN", "MERCADOPAGO_BACK_URL", "MERCADOPAGO_WEBHOOK_SECRET", "MERCADOPAGO_PLAN_IDS_JSON"],
  production: ["NODE_ENV", "DATABASE_URL", "REDIS_URL", "META_GRAPH_API_VERSION", "META_APP_SECRET", "META_WEBHOOK_VERIFY_TOKEN", "MERCADOPAGO_ACCESS_TOKEN", "MERCADOPAGO_BACK_URL", "MERCADOPAGO_WEBHOOK_SECRET", "MERCADOPAGO_PLAN_IDS_JSON"],
};

const placeholders = /^(SET_|CHANGE_ME|REPLACE_ME|YOUR_|TODO|example\.com|https?:\/\/your-domain)/i;
const missing = [];
const invalid = [];

for (const key of required[mode]) {
  const value = process.env[key]?.trim();
  if (!value) missing.push(key);
  else if (mode !== "local" && placeholders.test(value)) invalid.push(key);
}

if (process.env.NODE_ENV !== mode && !(mode === "local" && process.env.NODE_ENV === "development")) {
  invalid.push("NODE_ENV");
}

for (const key of ["DATABASE_URL", "REDIS_URL"]) {
  const value = process.env[key]?.trim();
  if (value && !/^(postgres(?:ql)?:\/\/|redis:\/\/)/i.test(value)) invalid.push(key);
}

if (process.env.MERCADOPAGO_BACK_URL && !/^https?:\/\/[^\s]+$/i.test(process.env.MERCADOPAGO_BACK_URL)) {
  invalid.push("MERCADOPAGO_BACK_URL");
}

try {
  if (process.env.MERCADOPAGO_PLAN_IDS_JSON) JSON.parse(process.env.MERCADOPAGO_PLAN_IDS_JSON);
} catch {
  invalid.push("MERCADOPAGO_PLAN_IDS_JSON");
}

if (missing.length || invalid.length) {
  if (missing.length) console.error(`Missing required environment variables: ${missing.join(", ")}`);
  if (invalid.length) console.error(`Invalid or placeholder environment variables: ${[...new Set(invalid)].join(", ")}`);
  console.error("No values were printed. Configure the environment through the platform secret manager and retry.");
  process.exit(1);
}

console.log(`Environment configuration valid for ${mode}.`);
