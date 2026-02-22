# Zhoolo Signal Bot

A comprehensive Telegram bot with AI integration (OpenRouter GPT-4o-mini) for Pocket Option affiliate promotion, MongoDB user tracking, and a web admin panel for validation management.

## Project Overview

This is a full-stack Node.js application that combines:
- **Telegram Bot**: Automated user onboarding with 5-step flow
- **AI Integration**: OpenRouter API (openai/gpt-4o-mini model) for personalized responses
- **MongoDB Database**: User tracking and message history
- **Admin Web Panel**: Dark-themed interface for validation and management

## Features

### Telegram Bot
- Auto-welcome message when users try to join @zhoolo channel
- 5-step user onboarding:
  1. Account creation prompt
  2. Screenshot validation
  3. Deposit request ($25 minimum)
  4. Deposit proof validation
  5. VIP access (@vipducooo)
- AI-powered responses using OpenRouter
- **Smart Response Validation**: AI checks all predefined messages for coherence with user context and reformulates if needed
- **Automated Reminder System**:
  - 30 minutes: "t'es tjr la ?" if no response
  - 1 hour: Account creation reminder if not created
  - 6 hours: Urgent reminder with affiliate link
  - After 24h: Automated ad campaigns every 6 hours
- Photo upload handling for screenshots
- Message history logging

### Admin Panel
- Login page (admin/0012345)
- Statistics dashboard with 4 cards + Mass DM report
- User management table with filtering and pagination
- Screenshot validation (approve/reject)
- Mass DM feature with success/failed tracking
- Clean Failed DMs functionality
- Dark theme with green/red action buttons

## Tech Stack

### Frontend
- React + TypeScript
- Wouter for routing
- TanStack Query for data fetching
- Shadcn UI components
- Tailwind CSS

### Backend
- Node.js + Express
- Telegraf for Telegram Bot API
- Mongoose for MongoDB
- Axios for OpenRouter API
- Express Session with MongoDB store

## Environment Variables

Required secrets (configured in Replit Secrets):
- `BOT_TOKEN` - Telegram bot token from @BotFather
- `MONGODB_URI` - MongoDB Atlas connection string
- `OPENROUTER_API_KEY` - OpenRouter API key
- `ADMIN_CHAT_ID` - Telegram chat ID of the admin (for receiving screenshots with Accept/Reject buttons)
- `SESSION_SECRET` - Session encryption key (optional, auto-generated)

Default admin credentials:
- Username: admin
- Password: 0012345

## Project Structure

```
├── ads/                # Ad campaigns folder
│   ├── ad1.txt        # Ad caption 1
│   ├── ad2.txt        # Ad caption 2
│   └── README.md      # Ads documentation
├── bot/
│   ├── telegram.ts    # Telegram bot logic
│   ├── ai.ts          # OpenRouter AI integration
│   └── reminders.ts   # Automated reminder system
├── client/
│   └── src/
│       ├── pages/
│       │   ├── login.tsx      # Admin login
│       │   └── dashboard.tsx  # Admin dashboard
│       └── App.tsx
├── db/
│   ├── connection.ts  # MongoDB connection
│   └── models.ts      # User and Message schemas
├── prompts/
│   ├── messages.ts    # Bot messages
│   ├── reminders.ts   # Reminder messages & delays
│   └── ...
├── scripts/           # Migration and utility scripts
│   ├── import-legacy-users.ts  # Full migration with welcome messages
│   ├── fast-import.ts          # Optimized bulk import
│   ├── check-progress.ts       # Check migration progress
│   └── README.md               # Migration documentation
├── server/
│   ├── index.ts       # Main server entry
│   └── routes.ts      # API routes
└── shared/
    └── schema.ts      # TypeScript types and Zod schemas
```

## User Flow

1. User sends `/start` to bot
2. Bot sends welcome message with video link
3. Bot asks user to create Pocket Option account
4. User sends account screenshot
5. Admin validates screenshot in panel
6. Bot requests deposit ($25 minimum)
7. User sends deposit proof
8. Admin validates deposit
9. Bot grants VIP access

## API Endpoints

### Authentication
- `POST /api/admin/login` - Admin login
- `POST /api/admin/logout` - Admin logout

### Admin Management
- `GET /api/admin/users` - Get all users
- `GET /api/admin/statistics` - Get statistics (includes last mass DM results)
- `POST /api/admin/validate` - Validate screenshot
- `POST /api/admin/mass-dm` - Send mass DM (returns success/failed counts)
- `DELETE /api/admin/clean-failed-dms` - Delete users who failed to receive mass DM

## Development Notes

- The bot uses long polling (not webhooks) for development
- All user messages and bot responses are logged to MongoDB
- The admin panel uses session-based authentication
- Screenshots are stored as Telegram file_id references
- **AI Response Validation**: Every predefined message is validated by AI before sending to ensure coherence with user context and onboarding phase
  - If predefined response is appropriate → sent as-is
  - If predefined response creates inconsistency → AI reformulates while respecting the current phase
  - Falls back to predefined response on API errors

## Migration Scripts

The project includes migration tools for importing users from legacy MongoDB databases:

### Available Commands
- `npm run migrate-legacy` - Full migration with welcome messages (slow for large datasets)
- `npm run migrate-legacy -- --dry-run` - Test migration without making changes
- `npm run migrate-legacy -- --skip-messages` - Import users without sending welcomes
- `npm run fast-import` - Optimized bulk import (recommended for 1000+ users)
- `tsx scripts/check-progress.ts` - Check current migration progress

### Migration Features
- ✅ Atomic upsert operations prevent duplicates
- ✅ Batch processing (500 users per batch)
- ✅ Automatic deduplication (skip existing users)
- ✅ Progress tracking and detailed logging
- ✅ Safe to re-run (idempotent)
- ✅ Dry-run mode for testing

See `scripts/README.md` for detailed migration documentation.

## Recent Changes

### November 17, 2025 (Late Evening)
- **Mass DM Performance Optimization**: Reduced sending time from 30+ minutes to ~5 minutes
  - Implemented parallel batch processing (20 messages per batch)
  - Added 1-second delay between batches to respect Telegram rate limits (30 msg/sec)
  - Changed saveMessage() to non-blocking (fire-and-forget with error logging)
  - Added progress logging with batch numbers and running totals
  - **6x faster** for 6000+ users: ~5 minutes instead of 33 minutes
  - Safely stays under Telegram's 30 messages/second limit

### November 17, 2025 (Evening)
- **Legacy User Migration System**: Successfully migrated 6499 users from old bot
  - Created comprehensive migration toolkit in `scripts/` folder
  - Implemented `import-legacy-users.ts` with dry-run and skip-messages modes
  - Built optimized `fast-import.ts` for bulk operations (500 users per batch)
  - Added progress tracking with `check-progress.ts`
  - Fixed timestamp preservation from MongoDB ObjectIds
  - Total migration time: ~5 minutes using fast-import
  - Final result: 6578 total users (6514 imported at step 0)
  - All users ready to receive welcome messages via Mass DM feature

### November 17, 2025 (Afternoon)
- **Added Mass DM Report System**: Real-time tracking and cleanup for mass messages
  - Statistics now include last mass DM results (success/failed counts)
  - New "Dernier Mass DM" card in dashboard displays immediately after sending
  - "Clean Failed DMs" button to remove users who failed to receive messages
  - Backend tracks failed user IDs for targeted cleanup
  - Statistics auto-refresh after mass DM via query invalidation
  
- **Enhanced User Management**: Advanced filtering and pagination
  - Filter dropdown to show all users or only users with screenshots
  - Pagination system (100 users per page) with next/previous navigation
  - Display shows current range (e.g., "1-100 of 250 users")
  - Smart page clamping handles edge cases (empty results, filter changes, deletions)
  - Pagination automatically resets when switching filters
  - Prevents navigation getting stuck on invalid pages

### November 3, 2025
- **Added Automated Reminder System**: Smart reminder scheduling to re-engage inactive users
  - 30 min reminder: "t'es tjr la ?" if no initial response
  - 1 hour reminder: Account creation check with affiliate button
  - 6 hours reminder: Urgent message with code promo FSRAFA
  - 24h+ automated ads: Rotating ad campaigns every 6 hours from `/ads` folder
  - Auto-cancels reminders when user progresses through onboarding
  - Implemented in `bot/reminders.ts` with full scheduling system

- **Added AI validation for predefined responses**: All predefined messages now pass through an AI validation layer that checks coherence and reformulates if needed
  - Prevents inconsistencies in bot responses
  - Adapts messages to user context while respecting onboarding phases
  - Implemented in `bot/ai.ts` with `validateAndRefineResponse()` function
  - Applied to all message touchpoints: welcome flow, affiliate links, screenshot responses, and admin validations

### November 14, 2025
- **Simplified Project Structure**: Moved all project files from test7-main/ subdirectory to workspace root
  - Eliminates path confusion between development and production environments
  - Build and run commands now execute from the same directory
  - Workflow configuration updated to run from root directory
  - Deployment configuration: `npm install && npm run build` → `npm start`
  - Project now has clean, standard structure at root level

- **Configured Production Deployment**: Set up proper deployment configuration for Replit
  - Build command: `npm install && npm run build` (compiles frontend and backend)
  - Run command: `npm start` (uses NODE_ENV=production)
  - Deployment type: VM (always-running for Telegram bot)
  - All required secrets verified and configured
  - Ready for production deployment

### Previous Updates
- Configured dark theme with green primary color for validation actions
- Implemented complete 5-step user onboarding flow
- Added AI-powered responses based on user progress
- Created admin panel with statistics and user management
- Integrated MongoDB for data persistence
- Added graceful error handling for MongoDB connection failures
- Created setup guide page with detailed configuration instructions
- Fixed login flow to properly handle API responses
