# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Commit messages follow the [Conventional Commits](https://www.conventionalcommits.org/) specification.

---

## [Unreleased]

### Added
- GitHub Actions CI workflow (Node 20.x / 22.x matrix, lint, test, coverage upload)
- GitHub Actions release workflow (artifact packaging on GitHub Release publish)
- ESLint flat config (`eslint.config.js`) with Node.js ESM rules
- `npm run lint` script
- `LICENSE` file (ISC)
- `CHANGELOG.md` (this file)

### Fixed
- Removed `package-lock.json` from `.gitignore` to allow `npm ci` in CI
- `prefer-const` violations in `audioProcessingService.js`, `keyManagementService.js`, `lineService.js`, and `proactivePromptService.js`

---

## [1.0.0] - 2024-01-01

### Added

#### Core Infrastructure
- Express.js server with ESM (`"type": "module"`)
- Environment variable validation on startup
- Helmet security headers and rate limiting middleware
- Centralised error handling middleware
- SQLite database (`better-sqlite3`) with migration support
- Redis / Bull queue integration for background jobs
- Node-cron scheduled tasks (weekly report, token refresh)

#### LINE Bot Integration
- LINE Messaging API webhook handler with signature verification
- Channel Access Token v2.1 with JWT Assertion auto-rotation
- Rich Menu setup and management
- LINE Flex Message templates for clinical data display
- LIFF (LINE Front-end Framework) bridge for SMART on FHIR login

#### SMART on FHIR / FHIR R4
- SMART on FHIR Standalone Launch with OAuth 2.0 + PKCE
- FHIR R4 patient and encounter data access via `fhirclient`
- TW Core IG extensions (National ID, Taiwan address formats)
- Safe `HumanName` array handling with localised fallbacks

#### Clinical Features
- Patient deceased status detection (`Patient.deceasedDateTime`, `Encounter.hospitalization.disposition`)
- LOINC-coded lab observations fetch and display
- ICD-10-CM / SNOMED CT diagnosis display
- Weekly clinical summary report generation

#### Palliative Care & Bereavement Features
- Ethnic background and cultural consultation flows
- Digital legacy recording and memoir management
- Legal document guidance and mediation support
- Bereavement session management and proactive prompts
- Social worker escalation button in every medical Flex Message

#### Security & Compliance
- AES-256-GCM encryption for stored files with key rotation
- TOTP two-factor authentication (gatekeeper) via `otplib`
- Admin authentication middleware
- Blockchain-based hash verification for encrypted files
- Taiwan PDPA compliance: no medical data stored on bot server
- Audit logging and metrics endpoints

#### AI & Audio
- Audio recording upload, processing (noise reduction, format conversion via ffmpeg)
- OpenAI and Deepgram SDK integration for transcription
- FormoSpeech integration for Mandarin / Taiwanese speech recognition
- ChromaDB vector database for RAG-based document retrieval
- Emotion analysis on transcribed audio

#### Testing
- Jest test suite (83 test files) with ESM support
- Supertest integration tests for all API routes
- Security, performance, and middleware test suites
- Global coverage threshold at 70% across `src/`
- `.env.test` fixture environment and test database isolation

[Unreleased]: https://github.com/HsuJudy/palliative-care-line-bot/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/HsuJudy/palliative-care-line-bot/releases/tag/v1.0.0
