# Meeting Summary Analyzer

AI-powered meeting transcript analysis with Russian support.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Get Anthropic API Key:**
   - Go to https://console.anthropic.com/
   - Create an API key

3. **Configure environment:**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` and add your API key:
   ```
   ANTHROPIC_API_KEY=your_api_key_here
   ```

4. **Run development server:**
   ```bash
   npm run dev
   ```

5. **Deploy to Vercel:**
   - Push to GitHub
   - Connect to Vercel
   - Add environment variable in Vercel dashboard

## Features

- Upload .docx files or paste transcripts
- AI analysis with Claude
- Russian language support
- PDF export
- Task tracking
- Decision logging
- Participant analysis

## Tech Stack

- Next.js 14
- TypeScript
- Mammoth.js for .docx parsing
- Anthropic Claude API
- Tailwind CSS (inline styles)