# NetZero – AI-Powered Carbon Reduction Advisor

[![Tech Stack](https://img.shields.io/badge/Stack-MERN%20%2B%20GenAI-brightgreen.svg)](#tech-stack)
[![RAG Pipeline](https://img.shields.io/badge/Architecture-RAG%20%2B%20Vector%20Search-blue.svg)](#rag-architecture)
[![LLM API](https://img.shields.io/badge/AI-Google%20Gemini%20API-orange.svg)](#features)

**NetZero** is a full-stack MERN application extended with a **Retrieval-Augmented Generation (RAG)** pipeline. It calculates individual carbon footprints deterministically across energy, transportation, cooking gas, and diet—and then delivers personalized, factually grounded carbon reduction recommendations backed by a curated sustainability knowledge base.

---

## 🌟 Key Features

* **Deterministic Carbon Footprint Calculation**: Computes exact monthly $CO_2$ emissions ($kg$) and category percentages ($Electricity, LPG, Travel, Food$) using verified mathematical formulas in JavaScript.
* **Retrieval-Augmented Generation (RAG) Advisor**: Analyzes user emission bottlenecks, retrieves relevant sustainability context, and generates source-cited action plans.
* **Vector Database & Similarity Search**: Utilizes **Cosine Similarity** ($\frac{\vec{A} \cdot \vec{B}}{\|\vec{A}\|\|\vec{B}\|}$) over 128-dimensional vector embeddings to query a curated knowledge base.
* **Recursive Document Chunking**: Implements text chunking ($400$ characters with $50$ character sliding overlap) to preserve context continuity.
* **Anti-Hallucination & Source Grounding**: Enforces strict system prompt constraints ($\text{temp} = 0.2$) requiring the LLM to cite sources (`[Source 1]`) and refuse unsupported claims.
* **Resilient Offline Fallback Mode**: Automatically degrades to direct vector chunk extraction if API limits or offline modes occur, ensuring 100% application uptime.
* **Modern Interactive UI**: Dynamic EJS interface featuring charts, loading state spinners, markdown advice cards, and collapsible source citations.

---

## 🏗️ RAG System Architecture

```
[User Form Inputs] ──► [Deterministic Math Engine] ──► [Percentage Breakdown]
                                                               │
                                                               ▼
[Grounding Citation UI] ◄── [Gemini LLM (temp=0.2)] ◄── [Top-K Vector Retrieval]
```

1. **Calculations**: User inputs are processed by deterministic JS handlers (`POST /calculator`).
2. **Query Formulation**: The engine extracts top emission drivers (e.g. Travel 55%) to build a domain query.
3. **Vector Retrieval**: Top-3 relevant context chunks are fetched from `data/vectorStore.json` using Cosine Similarity.
4. **Grounded Synthesis**: Context chunks + user statistics are passed to Gemini LLM with anti-hallucination rules.
5. **UI Citations**: Output is rendered in Markdown with collapsible source citations.

---

## 🛠️ Tech Stack

* **Frontend**: EJS, HTML5, CSS3, JavaScript, Chart.js, Bootstrap 5
* **Backend**: Node.js, Express.js, Passport.js, Express-Session
* **Database**: MongoDB, Mongoose
* **GenAI / RAG**: Google Gemini API (`@google/generative-ai`), Custom Vector Store, Cosine Similarity Math Engine
* **Tooling**: Dotenv, Bcrypt, Stripe

---

## 🚀 Quick Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/NetZero-AI-Advisor.git
cd NetZero-AI-Advisor
```

### 2. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 3. Environment Configuration
Create a `.env` file in the root directory:
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/netzeroDB
GEMINI_API_KEY=YOUR_FREE_GEMINI_API_KEY_FROM_GOOGLE_AI_STUDIO
SESSION_SECRET=netzero_secret_key
```

### 4. Run Knowledge Base Ingestion (Optional)
```bash
node rag/ingest.js
```

### 5. Start the Application
```bash
node app.js
```
Open **`http://localhost:3000/calculator`** in your browser!

---

## 📄 License
This project is open source and available under the [ISC License](LICENSE).


## Reproducible offline evaluation

Run `node benchmarks/evaluate.js > results-local.json` from the repository root. See [recorded results](benchmarks/results.json).

48 manually authored queries (12 per source category), 13 committed chunks, 128-dimensional hash vectors. Category relevance is defined by source file, not passage-level or human answer quality. Baseline: distinct lowercased alphanumeric query-token overlap against each chunk, stable original-order ties; both methods retrieve top 3. Hash retrieval Hit@1 36/48, Hit@3 46/48, Precision@3 68/144; lexical baseline 45/48, 47/48, 82/144 respectively. Full context 5,785 JS string characters; mean top-3 context 1,401.875 characters (75.77% reduction, excluding prompt overhead). All 50 synthetic footprint profiles produced a fallback response with three sources after 250 injected SDK failures. The recorded run executed the same evaluation function and fetched repository modules in an isolated JavaScript runtime using injected fs/SDK mocks; no live API, latency, answer quality or production uptime measured. The Node CLI wrapper is provided for reproduction, not independently executed in the original run. The stored vectors exactly match the fallback vectorizer, so live Gemini query vectors may be incompatible. Do not mix embedding models; regenerate the index with consistent embeddings before live evaluation. The lexical baseline wins on this small authored dataset. No production source changed.

Source blobs: vectorStore.js `632f9d4bedcf63be300420f9e9ecfcda9aa2681f`, ragService.js `022896818dd129b11b4e1f6ca9f6c8b1f5747493`, vectorStore.json `d815875e3424a75ead6b5e1c893336540738f3b1`.
