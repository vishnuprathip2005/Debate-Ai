# AI Debate Partner

An elite AI debate partner for any topic. Now powered by **Groq Llama 3.3** for deep contextual reasoning.

## 🚀 Setup Instructions

Follow these steps to run the project locally on your machine.

### 1. Prerequisites
- **Node.js**: Version 18 or higher installed on your system.
- **Groq API Key**: You already have one in your `.env` file.

### 2. Install Dependencies
Open your terminal in the project directory (`D:\project`) and run:
```bash
npm install
```

### 3. Configure API Key
The project uses a `.env` file for security. Ensure your `.env` file looks like this:
```env
GROQ_API_KEY=your-api-key-here
```
*(I have already created this file for you)*

### 4. Run the Server
Start the backend Express server:
```bash
npm start
```

### 5. Access the App
Open your web browser and navigate to:
**[http://localhost:3000](http://localhost:3000)**

---

## 🛠️ Key Features
- **Frontend**: Premium dark/light theme, interactive chat, history sidebar, and voice input.
- **Backend**: Secure Express server that proxies requests to Groq without exposing your API key to the browser.
- **Debate Modes**: Full Opposition, Devil's Advocate, Prep Mode, and Role Swap.
- **Export**: Export your debates as Markdown or PDF.

## 📁 Project Structure
- `server.js`: The backend Express server.
- `app.js`: Frontend application logic.
- `index.html` & `styles.css`: The UI and design.
- `.env`: Secure API key storage.
- `package.json`: Project manifest and scripts.
