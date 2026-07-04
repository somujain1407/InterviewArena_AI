# InterviewArena AI 🎯

An advanced, AI-powered mock interview platform built for the MCA Capstone project. InterviewArena AI allows candidates to practice interviews tailored to specific job descriptions, offering real-time AI evaluation, voice-to-text transcriptions, facial emotion analysis, and detailed PDF performance reports.

## 🚀 Innovation

Unlike traditional interview prep tools that only offer static questions, **InterviewArena AI** simulates a real, high-stakes interview environment. It leverages **Anthropic's Claude 3.5 Sonnet** to dynamically generate questions based on *any pasted Job Description*, ensuring context-aware technical and behavioral challenges. During the interview, it combines **Browser Native Speech Recognition** for real-time transcription and filler-word detection ("umm", "like") with **face-api.js** to continuously track the candidate's facial expressions and calculate a live Confidence Score. Finally, it synthesizes all verbal and non-verbal signals into a comprehensive, downloadable PDF report with actionable, AI-generated improvement tips.

## 🛠 Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Recharts
- **Backend:** Node.js, Express.js
- **Database:** MongoDB (via Mongoose)
- **AI Engine:** Anthropic Claude API (`claude-sonnet-4-20250514` model logic)
- **Face Analysis:** `face-api.js`
- **Speech Recognition:** Web Speech API
- **PDF Generation:** `jsPDF`, `jspdf-autotable`

## ⚙️ Setup Instructions

### Prerequisites
- Node.js (v18+)
- MongoDB running locally or a MongoDB Atlas URI
- Anthropic API Key

### 1. Clone & Install
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Environment Variables
Create a `.env` file in the `server` directory:
```env
PORT=5000
ANTHROPIC_API_KEY=your_anthropic_api_key_here
JWT_SECRET=your_jwt_secret_here
MONGO_URI=mongodb://localhost:27017/interviewarena
```

Create a `.env` file in the `client` directory:
```env
VITE_API_BASE_URL=http://localhost:5000
```

### 3. Face-API Models Download
The `face-api.js` models are required for the webcam emotion detection. 
They are automatically downloaded into `client/public/models/` via our initialization script, or you can manually download the `ssd_mobilenetv1`, `face_landmark_68`, and `face_expression` weights from [justadudewhohacks/face-api.js](https://github.com/justadudewhohacks/face-api.js/tree/master/weights) and place them in the `public/models` folder.

### 4. Run the Application
```bash
# Start the backend server (from /server)
npm run start

# Start the frontend client (from /client)
npm run dev
```

Visit `http://localhost:5173` in your browser.

## 📝 Features Checklist
- [x] JD Input → AI tailored questions
- [x] Voice recording → transcript → filler count
- [x] Webcam → emotion detection → confidence score
- [x] Per-answer AI feedback
- [x] Final report renders with all sections
- [x] PDF downloads successfully
- [x] Login/Register + session save functionality
- [x] Dashboard with past sessions history

*Built by a passionate MCA student for the final year capstone project.*
# InterviewArena_AI
