CREATE TABLE users (
  id          TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name        TEXT    NOT NULL,
  email       TEXT    NOT NULL UNIQUE,
  mobile      TEXT    NOT NULL UNIQUE,
  password    TEXT    NOT NULL,
  role        TEXT    NOT NULL DEFAULT 'fxpclient',
  submitted   INTEGER NOT NULL DEFAULT 0,
  is_verified INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    DEFAULT (datetime('now')),
  updated_at  TEXT    DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS offices (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  city       TEXT NOT NULL,
  country    TEXT NOT NULL,
  lat        REAL NOT NULL,
  lon        REAL NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_offices_country ON offices(country);
CREATE INDEX IF NOT EXISTS idx_offices_city ON offices(city);

CREATE TABLE IF NOT EXISTS receiving_accounts (
  id                  TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  secret              TEXT,
  currency            TEXT NOT NULL,
  bank_name           TEXT,
  bank_address        TEXT,
  routing_aba         TEXT,     -- Routing (RBA):
  swift_bic_code      TEXT,     -- Swift / Bic Code
  sort_code           TEXT,     -- Sort / BSP / Branch Code
  account_iban        TEXT,     -- Account / IBAN No:
  account_type        TEXT NOT NULL DEFAULT 'Checking',
  beneficiary_name    TEXT,
  status              TEXT NOT NULL DEFAULT 'pending', -- pending | active | rejected
  balance             REAL NOT NULL DEFAULT 0,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT
);

CREATE INDEX IF NOT EXISTS idx_recv_accounts_user ON receiving_accounts(user_id);

CREATE TABLE IF NOT EXISTS atm_cards (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id        TEXT NOT NULL REFERENCES receiving_accounts(id) ON DELETE CASCADE,
  token             TEXT,
  secret            TEXT,
  card_type         TEXT NOT NULL DEFAULT 'Debit',   -- Debit | Credit
  card_network      TEXT,                            -- Visa | Mastercard | UnionPay ...
  card_holder       TEXT,
  expiry            TEXT,                             -- MM/YY
  currency          TEXT NOT NULL DEFAULT 'USD',
  status            TEXT NOT NULL DEFAULT 'pending',  -- pending | active | rejected
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT
);

CREATE INDEX IF NOT EXISTS idx_atm_cards_user ON atm_cards(user_id);
  
CREATE TABLE family_members (
  id                 TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id            TEXT    NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name               TEXT    NOT NULL,
  nationalid         TEXT    NOT NULL,
  date_of_birth      TEXT,
  gender             TEXT,
  street_address     TEXT,
  city               TEXT,
  state              TEXT,
  postal_code        TEXT,
  country            TEXT,
  bank_name          TEXT,
  account_number     TEXT,
  routing_number     TEXT,
  acc_holder_name    TEXT,
  profile_key        TEXT,
  bank_key           TEXT,
  identity_key       TEXT,
  personal_complete  INTEGER DEFAULT 0,
  address_complete   INTEGER DEFAULT 0,
  bank_complete      INTEGER DEFAULT 0,
  docs_complete      INTEGER DEFAULT 0,
  created_at         TEXT DEFAULT (datetime('now')),
  updated_at         TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, nationalid)
);

CREATE TABLE appointments (
  id               TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id          TEXT    NOT NULL,
  member_id        TEXT    NOT NULL,
  sid              TEXT    NOT NULL,
  office_id        TEXT    REFERENCES offices(id),
  order_id         TEXT    UNIQUE,
  trnx_id          TEXT    UNIQUE,
  app_date         TEXT    NOT NULL,
  time_slot        TEXT    NOT NULL,
  coordinates      TEXT,              -- "City, Country" for office | "lat,lon" for doorstep
  service_type     TEXT    NOT NULL DEFAULT 'office',
  status           TEXT    NOT NULL DEFAULT 'pending',
  payment          TEXT    DEFAULT 'pending',
  pay_method       TEXT,
  created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
  checked_in_at    TEXT,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES family_members(id) ON DELETE CASCADE,
  FOREIGN KEY (sid) REFERENCES services(sid) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_appointments_user_id ON appointments(user_id);
CREATE INDEX idx_appointments_member_id ON appointments(member_id);
CREATE INDEX idx_appointments_sid ON appointments(sid);
CREATE INDEX idx_appointments_app_date ON appointments(app_date);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_appointments_office_id ON appointments(office_id);
CREATE INDEX idx_appointments_service_type ON appointments(service_type);

CREATE TABLE payment_links (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  amount        REAL NOT NULL,
  currency      TEXT NOT NULL DEFAULT 'PKR',
  status        TEXT NOT NULL DEFAULT 'pending', -- pending | confirmed | failed
  payer_name    TEXT,
  payer_email   TEXT,
  payer_mobile  TEXT,
  order_id      TEXT,
  trnx_id       TEXT,
  pay_method    TEXT,
  paid_manually INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT
);

-- Services catalog — one table for all 4 categories
CREATE TABLE IF NOT EXISTS services (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  sid            TEXT UNIQUE NOT NULL DEFAULT (lower(hex(randomblob(8)))),
  category       TEXT NOT NULL,          -- intl | local | ticketing | visa
  group_name     TEXT NOT NULL DEFAULT 'General',
  is_booking     BOOLEAN DEFAULT 0,
  slug           TEXT UNIQUE NOT NULL,
  name           TEXT NOT NULL,
  des            TEXT,
  features       TEXT,                   -- comma-separated
  required_docs  TEXT,                   -- comma-separated
  icon           TEXT,                   -- emoji
  charges        TEXT,                   -- charges value in usd or Custom Quote e.g., 28/Custom Quote
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_services_group ON services(category, group_name);

CREATE TABLE IF NOT EXISTS service_applications (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_sid  TEXT NOT NULL,
  service_slug TEXT NOT NULL,
  service_name TEXT NOT NULL,
  message      TEXT,
  status       TEXT NOT NULL DEFAULT 'new',
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_svc_apps_user ON service_applications(user_id);

-- ── International (intl) ─────────────────────────────────────────────────────

-- Business (LLC and LTD) Setup
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Business (LLC and LTD) Setup','usa-llc-formation','LLC Formation','Register a US LLC remotely with full documentation.','Articles of Organization,EIN Assistance,Operating Agreement,Same-week filing','CNIC (front and back),Passport-size photo,Proof of address','🏢','Custom Quote'),
('intl','Business (LLC and LTD) Setup','uk-ltd-formation','LTD Formation','Register a UK LTD remotely with full documentation.','Articles of Organization,EIN Assistance,Operating Agreement,Same-week filing','CNIC (front and back),Passport-size photo,Proof of address','🏢','Custom Quote'),
('intl','Business (LLC and LTD) Setup','express-ein','Express EIN','Fast-track US tax ID numbers for businesses LLC.','EIN in 24-48hrs,IRS liaison support','CNIC (front and back),Passport-size photo,Proof of address','🆔','29'),
('intl','Business (LLC and LTD) Setup','express-itin','Express ITIN','Fast-track US tax ID numbers for individuals.','ITIN application,IRS liaison support','CNIC (front and back),Passport-size photo,Proof of address','🆔','29'),
('intl','Business (LLC and LTD) Setup','registered-agent','Registered Agent','US registered agent service for legal document receipt and compliance.','Legal document receipt,Compliance alerts,Annual renewal','CNIC (front and back),Existing company registration proof','📍','Starting PKR 4,000/yr'),
('intl','Business (LLC and LTD) Setup','business-address','Business Address Service','US business address for mail forwarding and physical presence.','Mail forwarding,Street address,Scan and forward service','CNIC (front and back),Existing company registration proof','📬','Starting PKR 3,000/yr'),
('intl','Business (LLC and LTD) Setup','intl-mobile-numbers','Intl Mobile Numbers (UK, USA)','Get a real UK or USA mobile number for verification and banking.','SMS/Call forwarding,Local area codes,Instant activation','CNIC (front and back)','📱','Starting PKR 3,500'),
('intl','Business (LLC and LTD) Setup','reseller-certificate','Reseller Certificate','Sales tax exemption certificate for wholesale purchasing.','State-specific,Renewal reminders','CNIC (front and back),Existing company registration proof','📄','Starting PKR 10,000'),
('intl','Business (LLC and LTD) Setup','trademark-registration','Trademarks Registration','Protect your brand name and logo with US/UK trademark filing.','USPTO filing,Search and clearance,Certificate delivery','CNIC (front and back),Existing company registration proof','®️','Starting PKR 30,000'),
('intl','Business (LLC and LTD) Setup','legal-documentation','Legal and Documentation Services','Contracts, NDAs, privacy policies and digital signatures.','Contract Drafting,NDA Agreements,Privacy Policy,Digital Signature','CNIC (front and back),Existing company registration proof','⚖️','Starting PKR 5,000');

-- Business Banking and Payments
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Business Banking and Payments','payoneer-account','Payoneer Account Setup','Setup a verified Payoneer account for international payments.','Business verification,Bank linking,Multi-currency support','CNIC (front and back),Business registration document,Bank statement (last 3 months)','💳','Starting PKR 5,000'),
('intl','Business Banking and Payments','airwallex-account','Airwallex Account Setup','Setup a verified Airwallex account for global business payments.','Business verification,Bank linking,Multi-currency support','CNIC (front and back),Business registration document,Bank statement (last 3 months)','💳','Starting PKR 5,000'),
('intl','Business Banking and Payments','wise-account','Wise Account Setup','Setup a verified Wise account for international money transfers.','Business verification,Bank linking,Multi-currency support','CNIC (front and back),Business registration document,Bank statement (last 3 months)','💳','Starting PKR 5,000'),
('intl','Business Banking and Payments','mercury-account','Mercury Account Setup','Setup a verified Mercury bank account for US businesses.','Business verification,Bank linking,US banking features','CNIC (front and back),Business registration document,Bank statement (last 3 months)','💳','Starting PKR 5,000'),
('intl','Business Banking and Payments','stripe-paypal-setup','Stripe and PayPal Setup','Fully verified Stripe and PayPal business accounts.','Business verification,Bank linking,Dispute guidance','CNIC (front and back),Business registration document,Bank statement (last 3 months)','💰','Starting PKR 12,000'),
('intl','Business Banking and Payments','us-business-banking','Individual and Business Banking (US)','Open a real US bank account with debit card, remotely.','Physical debit card,Online banking,Wire transfers','CNIC (front and back),Business registration document,Bank statement (last 3 months)','🏦','Starting PKR 20,000');

-- E-commerce Store Setup
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','E-commerce Store Setup','ebay-store-setup','eBay Store Setup','Setup and configure a professional eBay store for selling.','Store approval,Listing optimization,Policy compliance,Inventory setup','CNIC (front and back),Business registration document,Bank account details','🛒','Starting PKR 15,000'),
('intl','E-commerce Store Setup','amazon-store-setup','Amazon Store Setup','Setup and configure a professional Amazon seller account.','Account approval,Store setup,Policy compliance,Product listing','CNIC (front and back),Business registration document,Bank account details','🛒','Starting PKR 15,000'),
('intl','E-commerce Store Setup','walmart-store-setup','Walmart Store Setup','Setup and configure a professional Walmart seller account.','Account approval,Store setup,Policy compliance,Inventory management','CNIC (front and back),Business registration document,Bank account details','🛒','Starting PKR 15,000'),
('intl','E-commerce Store Setup','shopify-store-setup','Shopify Store Setup','Setup and configure a professional Shopify e-commerce store.','Store setup,Theme installation,Product upload,Payment gateway integration','CNIC (front and back),Business registration document,Bank account details','🛒','Starting PKR 15,000');

-- Digital Services
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Digital Services','digital-marketing','Digital Marketing Services','Google, Meta and TikTok Ads plus SEO and social media management.','Google/Meta/TikTok Ads,SEO,Social Media Mgmt,YouTube Monetization','Brief requirement document (optional)','📈','Custom Quote'),
('intl','Digital Services','web-app-development','Web and App Development','WordPress, Laravel, and Android/iOS app development.','WordPress,Laravel/PHP,Android/iOS,Speed Optimization','Brief requirement document (optional)','💻','Custom Quote'),
('intl','Digital Services','graphic-video-services','Graphic and Video Services','Logo, brand design, social media posts, and video editing.','Logo and Branding,Social Posts,Explainer Videos,Video Editing','Brief requirement document (optional)','🎨','Starting PKR 3,000'),
('intl','Digital Services','cloud-hosting','Cloud and Hosting Solutions','Domains, hosting, business email, VPS and cloud setup.','Domain and Hosting,Business Email,cPanel/VPS,AWS/Google Cloud','Brief requirement document (optional)','☁️','Starting PKR 4,000'),
('intl','Digital Services','automation-tools','Online Tools and Automation','WhatsApp Cloud API, chatbots, CRM and scheduling automation.','WhatsApp API,Chatbots,CRM Integration,Booking Systems','Brief requirement document (optional)','🤖','Custom Quote');

-- ── Local (Pakistan) ─────────────────────────────────────────────────────────

-- Business Registration
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('local','Business Registration','secp-proprietorship','Proprietorship / SECP Registration','Register your business as a sole proprietorship or company with SECP.','SECP filing,Business name check,Digital certificate','CNIC (front and back),Passport-size photo,Business address proof','🏢','Starting PKR 8,000'),
('local','Business Registration','fbr-ntn-gst','FBR NTN and GST Registration','Get your National Tax Number and Sales Tax registration.','NTN issuance,GST/STRN,FBR e-portal setup','CNIC (front and back),Passport-size photo,Business address proof','🧾','Starting PKR 5,000'),
('local','Business Registration','chamber-of-commerce','Chamber of Commerce Membership','Register with your local Chamber of Commerce and Industry.','Membership certificate,Annual renewal support','CNIC (front and back),Passport-size photo,Business address proof','🏛️','Starting PKR 10,000'),
('local','Business Registration','trademark-pk','Trademark Registration (Pakistan)','Protect your brand under IPO Pakistan.','IPO filing,Search and clearance,Certificate delivery','CNIC (front and back),Passport-size photo,Business address proof','®️','Starting PKR 15,000');

-- Banking and Payments
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('local','Banking and Payments','business-bank-account','Business Bank Account','Open a current business bank account with a local bank.','Account opening,Documentation support,Cheque book','CNIC (front and back),Business registration document','🏦','Starting PKR 5,000'),
('local','Banking and Payments','payment-gateway-setup','Payment Gateways Setup','JazzCash, EasyPaisa and PayFast merchant integration.','Merchant approval,API integration,Testing support','CNIC (front and back),Business registration document','💳','Starting PKR 12,000');

-- ── Ticketing ────────────────────────────────────────────────────────────────

-- Flight Bookings
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('ticketing','Flight Bookings','domestic-flight-tickets','Domestic Flight Tickets','Book domestic flights across Pakistan at competitive rates.','Instant booking,Multiple airlines,24/7 support','CNIC or Passport copy,Travel dates','✈️','Service fee PKR 500'),
('ticketing','Flight Bookings','international-flight-tickets','International Flight Tickets','Book international flights with visa-ready itineraries.','Round-trip options,Fare comparison,E-ticket delivery','CNIC or Passport copy,Travel dates','🌐','Service fee PKR 1,000'),
('ticketing','Flight Bookings','group-ticketing','Group and Corporate Ticketing','Bulk ticket booking for families, teams and events.','Bulk discounts,Single invoice,Dedicated agent','CNIC or Passport copy,Travel dates','👥','Custom Quote');

-- Religious and Special Travel
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('ticketing','Religious and Special Travel','umrah-hajj-tickets','Umrah and Hajj Ticketing','Special group and individual fares for Umrah and Hajj travel.','Group discounts,Flexible dates,Baggage assistance','CNIC or Passport copy,Travel dates','🕋','Custom Quote');

-- Booking Support
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('ticketing','Booking Support','ticket-refund-rebooking','Ticket Refund and Rebooking','Assistance with cancellations, refunds and date changes.','Airline liaison,Refund tracking,Rebooking support','CNIC or Passport copy,Travel dates','🔄','Service fee PKR 500');

-- ── Visa Processing ──────────────────────────────────────────────────────────

-- Visa Consultation and Appointments
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('visa','Visa Consultation and Appointments','visa-consultation','Visa Consultation','Expert guidance on the right visa category for your travel purpose.','Eligibility check,Document checklist,Application strategy','CNIC (front and back),Passport copy,Passport-size photo,Bank statement (last 6 months)','🧭','Starting PKR 2,000'),
('visa','Visa Consultation and Appointments','visa-appointment-booking','Visa Appointment Booking','Priority appointment slot booking at embassies and consulates.','Slot tracking,Rescheduling help,Reminder alerts','CNIC (front and back),Passport copy,Passport-size photo,Bank statement (last 6 months)','📅','Starting PKR 3,000');

-- Visa Applications
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('visa','Visa Applications','usa-uk-visit-visa','USA and UK Visit Visa','Complete documentation and application support for visit visas.','Form filling,Cover letter,Bank statement guidance','CNIC (front and back),Passport copy,Passport-size photo,Bank statement (last 6 months)','🇺🇸','Starting PKR 15,000'),
('visa','Visa Applications','schengen-visa','Schengen Visa Processing','Application support for Schengen tourist and business visas.','Appointment booking,Document review,Travel insurance','CNIC (front and back),Passport copy,Passport-size photo,Bank statement (last 6 months)','🇪🇺','Starting PKR 15,000'),
('visa','Visa Applications','work-visa-processing','Work Visa Processing','End-to-end support for employment-based visa applications.','Employer documentation,Contract review,Embassy liaison','CNIC (front and back),Passport copy,Passport-size photo,Bank statement (last 6 months)','💼','Starting PKR 25,000');

INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Cloud and Hosting','domain-registration','Domain Registration','Register a new domain name for your business or brand.','Multiple TLDs (.com/.net/.io etc.),WHOIS Privacy,Free DNS Management','Brief requirement document (optional)','🌐','Starting PKR 1,500'),
('intl','Cloud and Hosting','web-hosting','Web Hosting','Shared or business web hosting for your website.','cPanel Access,SSL Certificate,99.9% Uptime','Brief requirement document (optional)','🖥️','Starting PKR 4,000'),
('intl','Cloud and Hosting','business-email','Business Email','Professional email hosting on your own domain.','Custom Domain Email,Spam Protection,Mobile Sync','Brief requirement document (optional)','📧','Starting PKR 2,000'),
('intl','Cloud and Hosting','vps-cpanel','VPS / cPanel Hosting','Managed VPS with cPanel for higher-traffic sites.','Root Access,cPanel/WHM,Managed Support','Brief requirement document (optional)','🖥️','Starting PKR 8,000'),
('intl','Cloud and Hosting','aws-gcloud-setup','AWS / Google Cloud Setup','Cloud infrastructure setup and configuration on AWS or GCP.','Server Provisioning,Load Balancing,Cost Optimization','Brief requirement document (optional)','☁️','Custom Quote');

INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Cloud and Hosting','whm-license','WHM Licence','WebHost Manager (WHM) license for managing multiple cPanel accounts on your server.','Full Root Access,Reseller Account Management,Server-wide Configuration,24/7 License Support','Brief requirement document (optional)','🖥️','Starting PKR 6,000'),
('intl','Cloud and Hosting','cpanel-license','cPanel Licence','Genuine cPanel license for your VPS or dedicated server.','Single/Multi-cPanel Options,Auto-Renewal Available,Instant Activation,Official Licensing','Brief requirement document (optional)','🖥️','Starting PKR 3,500'),
('intl','Digital Services','whatsapp-business-api','WhatsApp Business API','Official WhatsApp Business API setup for automated messaging, notifications and support.','Meta Business Verification,Green Tick Application,Bulk Messaging Setup,Webhook/CRM Integration','Business registration document,Brief requirement document (optional)','💬','Custom Quote');


-- ── Annual Report Filing (LLC compliance) ────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Business (LLC and LTD) Setup','annual-report-filing','Annual Report Filing','Stay compliant with mandatory annual state filings for your US LLC or LTD.','State Compliance Filing,Deadline Reminders,Registered Agent Coordination,Filing Confirmation','CNIC (front and back),Existing company registration proof','📋','Starting PKR 6,000/yr');

-- ── Revolut Business Setup ────────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Business Banking and Payments','revolut-business-setup','Revolut Business Setup','Setup a verified Revolut Business account for international payments and card issuing.','Business verification,Multi-currency accounts,Card issuing,Bank linking','CNIC (front and back),Business registration document,Bank statement (last 3 months)','💳','Starting PKR 5,000');

-- ── Etsy Store Setup ──────────────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','E-commerce Store Setup','etsy-store-setup','Etsy Store Setup','Setup and configure a professional Etsy store for selling handmade or vintage goods.','Store approval,Listing optimization,Policy compliance,Payment setup','CNIC (front and back),Business registration document,Bank account details','🛒','Starting PKR 15,000');

-- ── TikTok Shop Setup ─────────────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','E-commerce Store Setup','tiktok-shop-setup','TikTok Shop Setup','Setup and configure a professional TikTok Shop seller account.','Account approval,Store setup,Policy compliance,Product listing','CNIC (front and back),Business registration document,Bank account details','🛒','Starting PKR 15,000');

-- ── SSL Certificate ───────────────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Cloud and Hosting','ssl-certificate','SSL Certificate','SSL certificate installation and configuration for your website.','Domain Validation SSL,Auto-Renewal Setup,HTTPS Configuration,Browser Trust Padlock','Brief requirement document (optional)','🔒','Starting PKR 2,000/yr');

-- ── Google Workspace Setup ────────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Cloud and Hosting','google-workspace-setup','Google Workspace Setup','Professional Gmail, Drive, Calendar and Meet on your own business domain.','Custom Domain Gmail,Shared Drive,Admin Console Setup,Mobile Device Sync','Brief requirement document (optional)','📧','Starting PKR 3,500');

-- ── PSEB Registration ─────────────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('local','Business Registration','pseb-registration','PSEB Registration','Register with the Pakistan Software Export Board for IT export benefits and tax exemptions.','PSEB Certificate,Tax Exemption Guidance,Export Documentation,Annual Renewal Support','CNIC (front and back),Passport-size photo,Business address proof,Business registration document','💻','Starting PKR 10,000');

-- ── Canada Visit/Study Visa ───────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('visa','Visa Applications','canada-visit-study-visa','Canada Visit/Study Visa','Complete documentation and application support for Canada visit or study visas.','Form filling,SOP/Cover letter,Bank statement guidance,Biometrics assistance','CNIC (front and back),Passport copy,Passport-size photo,Bank statement (last 6 months)','🇨🇦','Starting PKR 20,000');

-- ── Australia Visit Visa ──────────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('visa','Visa Applications','australia-visit-visa','Australia Visit Visa','Complete documentation and application support for Australia visit visas.','Form filling,Cover letter,Bank statement guidance,Biometrics assistance','CNIC (front and back),Passport copy,Passport-size photo,Bank statement (last 6 months)','🇦🇺','Starting PKR 18,000');

-- ── Dubai/UAE Visa Processing ─────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('visa','Visa Applications','uae-visa-processing','Dubai/UAE Visa Processing','Fast-track visa processing for tourist, visit and employment visas to UAE.','Form filling,Fast-track processing,Status tracking,Embassy liaison','CNIC (front and back),Passport copy,Passport-size photo,Bank statement (last 6 months)','🇦🇪','Starting PKR 12,000');

-- ── Hotel Booking Assistance ──────────────────────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('ticketing','Booking Support','hotel-booking-assistance','Hotel Booking Assistance','Hotel reservations and confirmation letters for travel and visa purposes.','Best rate comparison,Instant confirmation,Visa-ready booking letters,Cancellation support','CNIC or Passport copy,Travel dates','🏨','Service fee PKR 500');


-- ── Fax Service (International → Digital Services) ───────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('intl','Digital Services','fax-service','Fax Service','Send and receive faxes online without a physical fax machine.','Send/Receive Fax,Digital Delivery,No Fax Machine Needed,Confirmation Receipt','Document to be faxed','📠','Starting PKR 500');

-- ── NADRA Services (Local → NADRA Services) ───────────────────────────────────
INSERT OR IGNORE INTO services (category, group_name, slug, name, des, features, required_docs, icon, charges) VALUES
('local','NADRA Services','id-card-modify-renew-reprint','ID Card (Modify/Renew/Reprint)','Modification, renewal or reprinting of your CNIC through NADRA.','Data Modification,Renewal Processing,Reprint Request,Status Tracking','CNIC (front and back),Passport-size photo,Supporting documents (if modifying data)','🪪','Starting PKR 2,000'),
('local','NADRA Services','crc-b-form','CRC / B-Form','Child Registration Certificate (B-Form) application for minors.','New Application,Correction Support,Fast Processing','Parent CNIC (front and back),Child'' s Birth Certificate,Passport-size photo of child','👶','Starting PKR 1,500'),
('local','NADRA Services','frc-family-certificate','FRC / Family Certificate','Family Registration Certificate showing family tree and relationships.','Family Tree Verification,Digital Copy,Fast Processing','Head of family CNIC (front and back),Family member CNICs/B-Forms','👨‍👩‍👧‍👦','Starting PKR 2,000'),
('local','NADRA Services','birth-certificate','Birth Certificate','Official birth registration certificate issuance.','NADRA Verified,Digital and Physical Copy,Fast Processing','Parent CNIC (front and back),Hospital birth record (if available)','📜','Starting PKR 1,500'),
('local','NADRA Services','death-certificate','Death Certificate','Official death registration certificate issuance.','NADRA Verified,Digital and Physical Copy,Fast Processing','Applicant CNIC (front and back),Deceased'' s CNIC copy,Medical/hospital death record (if available)','⚰️','Starting PKR 1,500'),
('local','NADRA Services','marriage-certificate','Marriage Certificate','NIKAHNAMA registration and marriage certificate issuance.','NADRA Verified,Digital and Physical Copy,Fast Processing','CNIC (front and back) of both spouses,Nikahnama copy','💍','Starting PKR 2,000'),
('local','NADRA Services','divorce-certificate','Divorce Certificate','Official divorce registration certificate issuance.','NADRA Verified,Digital and Physical Copy,Fast Processing','CNIC (front and back),Divorce/Khula decree copy','📄','Starting PKR 2,000'),
('local','NADRA Services','biometric-verification','Biometric Verification','Fingerprint and biometric identity verification service.','Fingerprint Verification,Identity Confirmation,NADRA Portal Access','CNIC (front and back)','🔐','Starting PKR 1,000'),
('local','NADRA Services','passport-new-renew','Passport (New / Renew)','New passport application or renewal processing support.','Application Filing,Document Review,Status Tracking,Appointment Booking','CNIC (front and back),Passport-size photo,Old passport copy (for renewal)','🛂','Starting PKR 5,000');
