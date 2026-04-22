<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />

# AI For Good Initiatives — Badge Directory

**A free, open directory of AI certifications from Google, Microsoft, IBM, AWS, and more.**

</div>

---

## What is this?

This is a badge discovery platform built for the [AI For Good Initiatives](https://www.linkedin.com/company/ai-for-good-initiatives/) community. The goal is simple — make it easy for anyone, anywhere to find and track free AI certifications from the world's top providers.

Everything listed is free to access. No paywalls, no referral links.

## Features

- **317+ certifications** scraped from 11 providers (Google Cloud, Microsoft, IBM, AWS, DeepLearning.AI, Kaggle, Harvard, NVIDIA, Hugging Face, Coursera, LinkedIn Learning)
- **AI Learning Path generator** — describe your goal and get a personalized curriculum
- **AI Chat Advisor** — ask questions about certifications and get recommendations
- **Compare mode** — select up to 3 certifications and compare them side by side
- **Progress tracking** — mark courses as In Progress or Completed, tracked locally
- **Star ratings** — rate certifications you've taken
- **Impact Dashboard** — charts showing provider and category distribution
- **Semantic search** — AI-powered search when the backend is running
- **Dark mode**, filters, bookmarks, social sharing

## Tech Stack

**Frontend** — React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion

**Backend** — Node.js, Express, MongoDB Atlas, Mongoose, Anthropic Claude API, Playwright (for scraping)

## Getting Started

### Frontend

```bash
npm install
npm run dev
```

Runs at `http://localhost:3000`. Works standalone with static data even without the backend.

Create a `.env` file in the root:
```
VITE_API_URL=http://localhost:3001/api
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_key
```

### Backend

```bash
cd backend
npm install
npm run dev
```

Runs at `http://localhost:3001`.

Create a `.env` file in `backend/`:
```
PORT=3001
MONGODB_URI=your_mongodb_connection_string
ANTHROPIC_API_KEY=your_anthropic_key
CLERK_SECRET_KEY=your_clerk_key
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### Populate the database

```bash
cd backend
npm run scrape
```

This runs all 11 scrapers and saves certifications to MongoDB. Takes about 3 minutes.

## Project Structure

```
├── src/                   # Frontend (React)
│   ├── components/        # UI components
│   ├── services/api.ts    # API client
│   ├── data.ts            # Static fallback data
│   └── App.tsx            # Main app
├── backend/
│   └── src/
│       ├── routes/        # API routes
│       ├── scrapers/      # Provider scrapers
│       ├── models/        # MongoDB schemas
│       └── services/      # AI service (Claude)
```

## Contributing

Contributions welcome — especially new scrapers for providers not yet covered, or improvements to existing ones.

---

Built with ❤️ for the AI For Good Initiatives community.
