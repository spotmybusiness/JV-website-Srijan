-- 0004_seed_classes.sql
-- Seeds Class V to Class XII across Bengali & English Medium + default urgent alert setting

INSERT INTO public.classes (grade, stream, section, medium, display_name)
VALUES
  -- Secondary (Classes V - X): General Stream, Bengali & English Medium
  (5,  'general', 'A', 'bengali', 'Class V - Sec A (Bengali Medium)'),
  (5,  'general', 'A', 'english', 'Class V - Sec A (English Medium)'),
  (6,  'general', 'A', 'bengali', 'Class VI - Sec A (Bengali Medium)'),
  (6,  'general', 'A', 'english', 'Class VI - Sec A (English Medium)'),
  (7,  'general', 'A', 'bengali', 'Class VII - Sec A (Bengali Medium)'),
  (7,  'general', 'A', 'english', 'Class VII - Sec A (English Medium)'),
  (8,  'general', 'A', 'bengali', 'Class VIII - Sec A (Bengali Medium)'),
  (8,  'general', 'A', 'english', 'Class VIII - Sec A (English Medium)'),
  (9,  'general', 'A', 'bengali', 'Class IX - Sec A (Bengali Medium)'),
  (9,  'general', 'A', 'english', 'Class IX - Sec A (English Medium)'),
  (10, 'general', 'A', 'bengali', 'Class X - Sec A (Bengali Medium)'),
  (10, 'general', 'A', 'english', 'Class X - Sec A (English Medium)'),

  -- Higher Secondary (Classes XI - XII): Science, Arts, Commerce
  (11, 'science',  'A', 'bengali', 'Class XI Science (Bengali Medium)'),
  (11, 'science',  'A', 'english', 'Class XI Science (English Medium)'),
  (11, 'arts',     'A', 'bengali', 'Class XI Arts (Bengali Medium)'),
  (11, 'arts',     'A', 'english', 'Class XI Arts (English Medium)'),
  (11, 'commerce', 'A', 'bengali', 'Class XI Commerce (Bengali Medium)'),
  (11, 'commerce', 'A', 'english', 'Class XI Commerce (English Medium)'),
  (12, 'science',  'A', 'bengali', 'Class XII Science (Bengali Medium)'),
  (12, 'science',  'A', 'english', 'Class XII Science (English Medium)'),
  (12, 'arts',     'A', 'bengali', 'Class XII Arts (Bengali Medium)'),
  (12, 'arts',     'A', 'english', 'Class XII Arts (English Medium)'),
  (12, 'commerce', 'A', 'bengali', 'Class XII Commerce (Bengali Medium)'),
  (12, 'commerce', 'A', 'english', 'Class XII Commerce (English Medium)')
ON CONFLICT (grade, stream, section, medium) DO NOTHING;

INSERT INTO public.site_settings (key, value)
VALUES (
  'urgent_alert_ribbon',
  '{
    "enabled": true,
    "message_en": "Urgent: BSP Portal-Generated Transfer Certificate (TC) submission required for Class XI Registration.",
    "message_bn": "জরুরি: একাদশ শ্রেণির রেজিস্ট্রেশনের জন্য BSP পোর্টাল-জেনারেটেড ট্রান্সফার সার্টিফিকেট (TC) জমা দেওয়ার বিজ্ঞপ্তি।",
    "href": "/notices"
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;
