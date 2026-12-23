INSERT INTO "Plan" ("id", "code", "name", "status", "entitlements", "pricingConfig", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), 'essential_v2', 'Essencial', 'ACTIVE', '{"messages.analyze":500,"users.seat":2,"whatsapp.number":1,"automation.chatbot":false,"jarvis.minutes":0}', '{"currency":"BRL","amount":197,"interval":"month"}', NOW(), NOW()),
  (gen_random_uuid(), 'professional_v2', 'Profissional', 'ACTIVE', '{"messages.analyze":1500,"users.seat":5,"whatsapp.number":2,"automation.chatbot":false,"jarvis.minutes":0}', '{"currency":"BRL","amount":397,"interval":"month"}', NOW(), NOW()),
  (gen_random_uuid(), 'business_v2', 'Business', 'ACTIVE', '{"messages.analyze":4000,"users.seat":12,"whatsapp.number":4,"automation.chatbot":false,"jarvis.minutes":0}', '{"currency":"BRL","amount":797,"interval":"month"}', NOW(), NOW())
ON CONFLICT ("code") DO NOTHING;
