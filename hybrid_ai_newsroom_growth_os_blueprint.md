# Hybrid AI Newsroom & Growth OS

## Product Blueprint, Architecture & Development Roadmap

**Version:** 1.0\
**Date:** 9 November 2026\
**Pilot:** One regional news channel\
**Deployment:** Office-based 24×7 Ubuntu backend server; separately
hosted frontend

------------------------------------------------------------------------

## 1. Product Vision

Build a Hybrid AI Newsroom & Growth OS that helps a news channel:

1.  Discover relevant news and trending topics.
2.  Research stories and preserve source references.
3.  Verify information through a human editorial workflow.
4.  Plan and create articles, headlines, scripts and social captions.
5.  Monitor YouTube, Facebook and Instagram performance.
6.  Interpret real performance metrics and recommend improvements.
7.  Operate reliably on a low-cost, self-hosted backend.

The initial pilot serves one news channel. The architecture must be
tenant-aware so that it can evolve into a multi-tenant SaaS product
without a major rewrite.

### Core workflow

**Discover → Collect → Organize → Research → Verify → Plan → Create →
Approve → Publish → Analyze → Improve**

AI-generated news must remain a draft until a human editor verifies and
approves it. The system must not autonomously publish news or social
posts.

------------------------------------------------------------------------

## 2. Confirmed Constraints and Decisions

  -----------------------------------------------------------------------
  Area                                Decision
  ----------------------------------- -----------------------------------
  Frontend                            Separate hosting; Next.js +
                                      Tailwind CSS

  Backend                             Existing Node.js + Express project

  Database                            Existing MongoDB Atlas

  Office server                       Existing PC running Ubuntu Server

  Server operation                    Intended 24×7

  Internet                            200 Mbps office fiber

  Power backup                        Approximately 1 hour for PC, router
                                      and ONT

  Current hardware                    8GB RAM, SSD, no dedicated GPU; CPU
                                      model not yet confirmed

  RAM target                          Upgrade to 16GB after compatibility
                                      check

  AI                                  Cloud API first: Gemini; optional
                                      Groq provider

  Local processing                    Deterministic Node.js processing
                                      first

  Job queue                           MongoDB-backed queue initially; no
                                      Redis at pilot start

  Social publishing                   Not in scope; Facebook and
                                      Instagram are read-only

  Existing news portal                Integrate through its existing API;
                                      do not rebuild it

  Local LLM                           Optional future experiment after
                                      RAM upgrade

  SaaS billing                        Future phase, not pilot scope
  -----------------------------------------------------------------------

**Hosting note:** This is an internal/early pilot architecture, not a
high-availability commercial SaaS guarantee. Office power, ISP, PC and
storage failures can interrupt service. Add tested backups and a future
failover hosting plan before promising commercial uptime.

------------------------------------------------------------------------

## 3. High-Level Architecture

``` text
                 SEPARATELY HOSTED FRONTEND
                Next.js + Tailwind Dashboard
                            |
                       HTTPS / API
                            |
                 CLOUDFLARE TUNNEL (optional)
                            |
                  OFFICE UBUNTU SERVER
                  --------------------
                  Nginx Reverse Proxy
                            |
                  Node.js / Express API
                            |
       +--------------------+--------------------+
       |                    |                    |
   AI Gateway          News Engine         Integration Hub
       |                    |                    |
  Gemini / Groq       RSS / Portal       YouTube / Meta / Trends
       |
  Task Router
       |
  Local deterministic processing where suitable

       +--------------------+--------------------+
                            |
                  MongoDB Atlas
                            |
             MongoDB-backed Background Jobs
                            |
                  Worker Process (systemd)
```

### Responsibility boundaries

-   **Frontend:** Presentation, forms, dashboards, filters and user
    interactions.
-   **Backend API:** Authentication, authorization, business rules,
    validation and data access.
-   **Worker:** Scheduled collection, AI jobs, analytics sync, retries
    and notifications.
-   **AI Gateway:** Provider selection, task policies, prompt versions,
    schema validation and usage logs.
-   **MongoDB Atlas:** Persistent application data and job state.
-   **External providers:** AI APIs and authorized platform APIs.

The frontend must never call Gemini, Groq, Meta or YouTube APIs using
secret credentials directly. All secrets remain on the backend.

------------------------------------------------------------------------

## 4. Product Modules

### 4.1 News Discovery and Collection

-   Existing news portal API adapter.
-   Google News RSS collector.
-   Google Trends topic discovery.
-   News source and publisher metadata.
-   Article URL normalization and content hashing.
-   Duplicate detection.
-   Category classification.
-   Location/entity matching.
-   Related-story clustering.
-   Collection status and error visibility.

Google News RSS is a discovery feed, not a full-article API. Preserve
publisher attribution and source links. Do not treat RSS descriptions as
permission to reproduce full publisher articles.

Google Trends interest values are relative, typically normalized to a
0--100 scale; they are not absolute search-volume counts.

### 4.2 AI Research Assistant

-   Story summaries.
-   Key fact extraction.
-   Who / What / When / Where / Why extraction.
-   Cross-source comparison.
-   Conflicting-claim identification.
-   Missing-information checklist.
-   Research report with source references.
-   Human verification status.

AI must distinguish sourced facts, claims and unknowns. It must not
fabricate citations or declare an unverified story confirmed.

### 4.3 AI Newsroom / Content Studio

-   Hindi article drafts.
-   Headline alternatives.
-   Short news scripts.
-   YouTube title and description drafts.
-   Thumbnail text suggestions.
-   Facebook and Instagram caption drafts.
-   Hashtag suggestions.
-   Short-form video scripts.
-   Rewriting and language conversion.
-   Editorial quality checklist.

All generated content is saved as a draft. Human approval is required
before publishing.

### 4.4 Social Analytics

**YouTube** - Authorized channel connection. - Channel and video
metrics. - Views, watch time, subscribers and available retention
metrics. - Historical analytics snapshots.

**Facebook** - Authorized Page insights where permissions and account
eligibility allow. - Read-only monitoring.

**Instagram** - Authorized Professional account insights where
permissions and account eligibility allow. - Read-only monitoring.

Meta permissions, account types, app review and advanced access may be
required. Confirm current API availability before committing to a
metric.

### 4.5 Growth Intelligence

-   Topic/category performance.
-   Video and content comparisons.
-   Reach and engagement trends.
-   Retention analysis where data is available.
-   Publishing-time comparisons where sample size supports it.
-   Local versus national topic comparisons.
-   Weekly/monthly reports.
-   Recommendations grounded in backend-calculated metrics.

Backend code calculates metrics. The LLM interprets supplied metrics; it
must not invent numbers.

### 4.6 Editorial Calendar

-   Daily and weekly planning.
-   Topic selection.
-   Draft status.
-   Editorial owner and due date.
-   Approval workflow.
-   Planned versus completed content.

### 4.7 Competitor Research

-   Public channel/video discovery.
-   Public title, description and topic comparisons.
-   Public content-gap observations.
-   Benchmarking only from accessible public data.

Do not imply access to private competitor analytics.

### 4.8 AI Control Center

-   Provider/model configuration.
-   Task-level routing policies.
-   Prompt versioning.
-   Token and cost tracking where provider data supports it.
-   Daily/monthly limits.
-   Failed job inspection and retry.
-   Provider health and fallback policy.

### 4.9 Reports and Notifications

-   Daily newsroom report.
-   Weekly/monthly channel report.
-   PDF and CSV export.
-   In-app/email notifications initially.
-   WhatsApp notifications can be considered later.

### 4.10 SaaS Administration (future)

-   Multiple tenants/channels.
-   Tenant-specific integrations.
-   Invitations, roles and permissions.
-   Usage quotas and billing.
-   Audit logs and tenant-level reporting.

------------------------------------------------------------------------

## 5. Frontend Navigation

1.  Overview
2.  News Discovery
3.  Research Center
4.  Verification Queue
5.  Content Studio
6.  Editorial Calendar
7.  Growth Analytics
8.  Competitor Research
9.  Integrations
10. AI Control Center
11. Reports
12. Settings and Users

### Dashboard KPIs

-   News collected today.
-   Trending topics.
-   Research pending.
-   Editorial approvals pending.
-   Drafts created.
-   YouTube views and subscribers.
-   Facebook/Instagram reach and engagement, where available.
-   AI usage and estimated cost.
-   API/worker/server health.

------------------------------------------------------------------------

## 6. Backend Project Structure

Adapt this structure to the existing codebase; do not blindly replace
working modules.

``` text
backend/
  src/
    config/
      database.js
      env.js
      providers.js

    modules/
      auth/
      tenants/
      users/
      dashboard/

      integrations/
        news-portal/
        google-news/
        google-trends/
        youtube/
        facebook/
        instagram/

      discovery/
      news/
      research/
      verification/
      newsroom/
      content/
      calendar/
      analytics/
      growth/
      competitors/
      reports/
      notifications/

      ai/
        gateway/
        router/
        providers/
          gemini/
          groq/
          ollama/       # future adapter only
        prompts/
        schemas/
        usage/
        evaluation/

    middlewares/
    routes/
    utils/
    jobs/
    workers/
    server.js

  package.json
```

Each module should have a clear service boundary. Depending on the
current project conventions, use controllers, services, models,
validators and routes without introducing unnecessary abstraction.

------------------------------------------------------------------------

## 7. Initial MongoDB Collections

  -----------------------------------------------------------------------
  Collection                          Purpose
  ----------------------------------- -----------------------------------
  tenants                             Organization/channel boundary

  users                               User accounts and roles

  integrations                        Connected provider accounts and
                                      encrypted credentials

  newsSources                         RSS feeds and portal sources

  newsArticles                        Collected news metadata and content
                                      permitted for storage

  newsClusters                        Related story groups

  researchReports                     Research output and source
                                      references

  verificationRecords                 Human verification decisions

  contentDrafts                       AI and human-created drafts

  editorialCalendar                   Planned content

  analyticsSnapshots                  Historical platform metrics

  competitorChannels                  Public competitor references

  aiJobs                              Background job state

  aiResults                           AI task output

  aiUsageLogs                         Provider/model/token/cost usage

  notifications                       User notifications

  auditLogs                           Important user/system actions
  -----------------------------------------------------------------------

### Multi-tenant rules

-   Every tenant-owned record includes `tenantId`.
-   Derive `tenantId` from the authenticated user/session on the server.
-   Never trust a client-supplied `tenantId`.
-   Apply tenant-scoped queries and indexes.
-   Encrypt OAuth refresh/access tokens at rest.
-   Keep secrets out of logs and frontend bundles.
-   Record important administrative and editorial actions.

### Example news article fields

``` js
{
  tenantId,
  sourceId,
  title,
  description,
  sourceUrl,
  publisher,
  language,
  category,
  location,
  publishedAt,
  collectedAt,
  contentHash,
  clusterId,
  aiStatus
}
```

### Example AI job fields

``` js
{
  tenantId,
  taskType,
  inputRef,
  preferredProvider,
  assignedProvider,
  status,
  retryCount,
  idempotencyKey,
  createdAt,
  updatedAt
}
```

Do not copy large article bodies into every job. Store references and
fetch required data when processing.

------------------------------------------------------------------------

## 8. AI Gateway Design

All AI calls go through one backend gateway.

### Responsibilities

1.  Accept a typed task request.
2.  Check tenant policy and data sensitivity.
3.  Select a permitted provider/model.
4.  Load a versioned prompt.
5.  Call the provider with timeout and bounded retries.
6.  Validate structured output using Zod.
7.  Save the result and usage metadata.
8.  Return a typed result or a clear failure.

### Initial task routing

  -----------------------------------------------------------------------
  Task                                Initial implementation
  ----------------------------------- -----------------------------------
  URL normalization                   Local Node.js

  Hash/deduplication                  Local Node.js

  Fuzzy title matching                Local library/rules

  Category detection                  Local rules initially

  Location matching                   Local dictionaries

  Analytics calculations              Backend code

  Article summary                     Gemini API

  Research synthesis                  Gemini API with available
                                      grounding/search workflow

  Headline suggestions                Gemini API

  Growth interpretation               Backend metrics + Gemini

  Sensitive/private data              Local or blocked unless explicitly
                                      permitted
  -----------------------------------------------------------------------

Provider model IDs, quotas and prices must be checked against current
official documentation at implementation time. Do not hardcode
assumptions about free quotas.

------------------------------------------------------------------------

## 9. API Namespace Plan

``` text
/api/v1/auth
/api/v1/dashboard

/api/v1/news
/api/v1/discovery
/api/v1/research
/api/v1/verification

/api/v1/content
/api/v1/calendar

/api/v1/integrations
/api/v1/youtube
/api/v1/facebook
/api/v1/instagram

/api/v1/analytics
/api/v1/growth
/api/v1/competitors

/api/v1/ai
/api/v1/jobs
/api/v1/reports
/api/v1/notifications

/api/v1/users
/api/v1/settings
```

Use consistent pagination, filtering, validation, error responses and
authorization. Do not expose provider secrets or internal stack traces.

------------------------------------------------------------------------

## 10. Background Processing

Initial pilot uses a MongoDB-backed queue to avoid Redis overhead.

### Worker responsibilities

-   Poll due jobs.
-   Claim jobs atomically with a lease.
-   Process one job at a time initially.
-   Use idempotency keys.
-   Retry transient errors with exponential backoff.
-   Mark permanent failures.
-   Recover expired/stuck jobs.
-   Record worker heartbeat.
-   Avoid duplicate collection and duplicate AI charges.

Separate API and worker into independent Linux `systemd` services.

------------------------------------------------------------------------

## 11. Office Server Deployment

### Target setup

-   Ubuntu Server LTS, minimal installation.
-   Ethernet connection to office router.
-   DHCP reservation or stable LAN address.
-   Node.js LTS.
-   Nginx reverse proxy.
-   Express API bound to localhost.
-   Worker managed by systemd.
-   Cloudflare Tunnel for remote access if appropriate.
-   UFW firewall.
-   SSH key authentication.
-   MongoDB Atlas connection.
-   External uptime monitoring.
-   Automated backups and restore tests.

### Power and network

-   UPS must power the PC, router and fiber ONT.
-   Test actual runtime under server load.
-   Configure BIOS restore-on-AC-power.
-   Configure graceful shutdown on low UPS battery if supported.
-   Confirm ISP upload speed and public outbound IP behavior.
-   Do not expose MongoDB, SSH or Ollama ports publicly.
-   A tunnel does not guarantee uptime or eliminate ISP/PC failure.

### Deployment services

``` text
newsroom-api.service
newsroom-worker.service
cloudflared.service
nginx.service
```

Do not deploy Docker, Redis, local MongoDB or a local LLM in the first
lightweight pilot unless a measured requirement justifies it.

------------------------------------------------------------------------

## 12. Security and Reliability Requirements

-   HTTPS for all public traffic.
-   Secure, HttpOnly, SameSite cookies as appropriate.
-   Strict CORS allowlist for frontend origins.
-   Authentication and role-based authorization.
-   API rate limiting.
-   Input validation.
-   OAuth token encryption.
-   Secret management through environment/configuration outside source
    control.
-   Audit logs for sensitive actions.
-   Tenant isolation tests.
-   Database backup and restore tests.
-   Worker retry and idempotency tests.
-   Dependency updates and vulnerability review.
-   External uptime monitoring.
-   Documented incident and recovery procedure.

The office PC is a pilot server, not a high-availability production
cluster. Plan a VPS or secondary failover server before offering uptime
guarantees to paying customers.

------------------------------------------------------------------------

## 13. Development Roadmap

### Release 0 -- Existing System Audit

-   Inspect current backend folder structure.
-   Inspect package.json and Node version.
-   Inventory existing routes, models, middleware and services.
-   Verify auth, RBAC and tenant assumptions.
-   Review existing portal API.
-   Identify modules to reuse, modify or create.
-   Establish a baseline test suite.

**Exit condition:** A written reuse/change/new-module map exists. No
working module is rewritten without a reason.

### Release 1 -- Core Newsroom

-   Portal API adapter.
-   Google News RSS collector.
-   Google Trends ingestion.
-   News source registry.
-   Article storage and deduplication.
-   Category/location detection.
-   Story clustering.
-   MongoDB-backed jobs and worker.
-   AI Gateway and Gemini adapter.
-   AI summaries and research reports.
-   Human verification workflow.
-   Basic Content Studio.
-   Basic dashboard.

### Release 2 -- Social Analytics

-   YouTube OAuth and authorized analytics.
-   Channel and video analytics snapshots.
-   Facebook Page read-only integration.
-   Instagram Professional account read-only integration.
-   Permission/error handling.
-   Daily/weekly analytics reports.

Start Meta app setup and permission review early; approvals can take
time.

### Release 3 -- Growth Intelligence

-   Editorial calendar.
-   Growth analysis engine.
-   Public competitor research.
-   Content performance comparison.
-   Metric-grounded AI recommendations.
-   AI Control Center.
-   Usage/cost reporting.
-   PDF/CSV exports.

### Release 4 -- Pilot Hardening and SaaS Readiness

-   Tenant isolation tests.
-   Roles and permissions.
-   OAuth encryption.
-   Audit logs.
-   Rate limits and quotas.
-   Backup/restore tests.
-   Provider failure tests.
-   Monitoring and recovery tests.
-   Meta permission review.
-   Pilot feedback and fixes.

**Estimated solo development window:** approximately 8--12 weeks if
existing modules and APIs are reusable. External API approval,
integration restrictions and debugging may extend this.

------------------------------------------------------------------------

## 14. Explicitly Out of Scope for Initial Pilot

-   Automatic social media posting.
-   Autonomous AI publishing.
-   Full local LLM training or fine-tuning.
-   Complex multi-agent orchestration.
-   AI video generation pipeline.
-   Redis/Kafka infrastructure.
-   SaaS subscription billing.
-   Mobile application.

------------------------------------------------------------------------

## 15. Pilot Acceptance Criteria

Version 1.0 is ready for pilot when:

-   One channel is connected.
-   Existing portal articles sync reliably.
-   Google News RSS discovery works.
-   Trends data is stored with correct interpretation.
-   Duplicate stories are reduced.
-   AI research preserves source references.
-   Human verification and approval work.
-   Content drafts can be created and edited.
-   YouTube analytics are sourced from authorized APIs.
-   Meta read-only analytics work where approved.
-   Growth recommendations reference real backend metrics.
-   Worker restarts recover pending jobs safely.
-   Usage and failures are visible.
-   Backups can be restored.
-   External monitoring detects server downtime.
-   No AI content is automatically published.

------------------------------------------------------------------------

## 16. Immediate Next Step: Audit the Existing Backend

Before writing new modules, inspect the existing repository.

Share these items:

1.  Backend folder tree (2--4 levels deep).
2.  `package.json`.
3.  Main server entry file (`server.js`, `app.js` or equivalent).
4.  Existing route list.
5.  Existing auth middleware and role middleware file names.
6.  Existing news portal API routes/client code.
7.  Current `.env` variable names only --- **never share secret values,
    API keys, passwords, JWT secrets or OAuth tokens**.

### Audit output to produce

-   Reusable modules.
-   Modules needing modification.
-   Missing modules to create.
-   Existing API compatibility map.
-   Database model changes.
-   First implementation sprint with exact files and order.

**Do not replace the existing backend or regenerate the whole project.
Extend the working codebase incrementally.**

------------------------------------------------------------------------

## 17. Useful Official Documentation

-   Ubuntu Server: https://ubuntu.com/server
-   Node.js: https://nodejs.org/en/download
-   MongoDB Atlas: https://www.mongodb.com/docs/atlas/
-   Gemini API: https://ai.google.dev/gemini-api/docs
-   YouTube Data API: https://developers.google.com/youtube/v3
-   YouTube Analytics API:
    https://developers.google.com/youtube/analytics
-   Meta Graph API: https://developers.facebook.com/docs/graph-api/
-   Cloudflare Tunnel:
    https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/

------------------------------------------------------------------------

**Project principle:** Build the smallest reliable newsroom that solves
the pilot's real workflow. Reuse the existing portal and backend, keep
AI replaceable, keep humans responsible for editorial decisions, and add
SaaS complexity only after the pilot proves value.
