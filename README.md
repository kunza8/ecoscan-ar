# EcoScan AR - AI-Powered Waste Classification

**Live Demo:** [https://fad25836.ecoscan-ar.pages.dev](https://fad25836.ecoscan-ar.pages.dev)

A Progressive Web App that uses AI to classify waste and provide disposal guidance, with special focus on toxic and hazardous materials that could harm the environment if disposed improperly.

## About This App

EcoScan AR helps users identify what type of waste they have and shows them exactly how to dispose of it safely. The app is especially designed to recognize **toxic and hazardous waste** (like lithium batteries, chemicals, paint, electronics) that many people don't realize they shouldn't put in normal trash.

**Key Features:**
- 📱 Mobile-first design with ultra-wide camera capture (21:9 aspect ratio)
- 🤖 Multi-AI detection using Google Vision API + TensorFlow.js
- ♻️ Step-by-step disposal instructions that change for each step
- 📍 Shows nearest disposal centers and recycling stations
- ⚠️ Special detection for toxic waste that could explode or leak (like lithium batteries)
- 💜 Modern purple/pink UI design
- 📱 PWA - Install on your phone like a native app

## Quick Start

### For Mobile Users
Visit [https://fad25836.ecoscan-ar.pages.dev](https://fad25836.ecoscan-ar.pages.dev) on your phone and add to home screen.

### For Developers

```bash
# Clone the repo
git clone https://github.com/your-username/ecoscan-ar.git
cd ecoscan-ar

# Install dependencies
npm install

# Set up environment
cp .env.local.example .env.local
# Add your Google Vision API key to .env.local

# Run locally
npm start
# Open http://localhost:3000
```

## Environment Setup

Create `.env.local` with:
```env
REACT_APP_GOOGLE_VISION_API_KEY=your_google_vision_api_key
```

Get your API key from [Google Cloud Console](https://console.cloud.google.com/) → Enable Vision API → Create API Key.

## Tech Stack

- **Frontend:** React 18 + TypeScript + Tailwind CSS
- **AI/ML:** Google Cloud Vision API + TensorFlow.js (COCO-SSD)
- **Camera:** Ultra-wide capture (3840x1080, 21:9 aspect ratio)
- **PWA:** Service Worker + Web App Manifest
- **Hosting:** Cloudflare Pages with Wrangler CLI
- **Security:** HSTS, CSP, modern security headers

## Project Structure

```
src/
├── components/           # React components
│   ├── Camera.tsx       # Ultra-wide camera interface
│   ├── Scanner.tsx      # AI detection pipeline
│   ├── Results.tsx      # Analysis results display
│   └── DisposalInstructions.tsx  # Step-by-step disposal guide
├── services/            # AI and API integrations
│   ├── visionAPI.ts     # Google Vision client
│   ├── cocoDetection.ts # TensorFlow.js offline detection
│   └── classification.ts # Waste classification logic
├── types/               # TypeScript interfaces
└── utils/               # Shared utilities
```

## Deployment

```bash
# Build for production
npm run build

# Deploy to Cloudflare Pages
npx wrangler pages deploy build
```

## Why This App Matters

Many people don't realize that items like lithium batteries, fluorescent bulbs, paint, and electronics contain toxic materials that can:
- 💥 Explode in garbage trucks or landfills
- 🌊 Leak chemicals into groundwater
- 🔥 Cause fires in recycling facilities
- 🌍 Harm the environment for decades

EcoScan AR helps people identify these dangerous items and find the right disposal locations, protecting our environment and keeping waste workers safe.

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/awesome-feature`
3. Commit your changes: `git commit -m 'Add awesome feature'`
4. Push to the branch: `git push origin feature/awesome-feature`
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

---

*Made with ❤️ by **Phurba** for **HackHarvard***