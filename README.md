# Ollama Chatbot

A web-based chatbot application with a Flask backend that connects to a local Ollama instance. Features real-time streaming responses and configurable model selection.

## Features

- Real-time streaming chat responses using Server-Sent Events (SSE)
- Configurable Ollama model selection via dropdown
- Clean, modern, and responsive UI
- Conversation history management
- Error handling and user feedback
- Mobile-friendly design

## Prerequisites

- Python 3.9 or higher
- [Ollama](https://ollama.ai/) installed and running locally
- At least one Ollama model downloaded (e.g., `ollama pull qwen2.5-coder:7b`)

## Installation

1. Clone or download this repository

2. Create a virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. (Optional) Create a `.env` file for custom configuration:
```bash
cp .env.example .env
# Edit .env with your preferred settings
```

## Configuration

You can customize the application by creating a `.env` file or setting environment variables:

- `OLLAMA_BASE_URL`: Ollama API URL (default: `http://localhost:11434`)
- `DEFAULT_MODEL`: Default Ollama model to use (default: `qwen2.5-coder:7b`)
- `FLASK_PORT`: Port for Flask server (default: `3000`)
- `FLASK_DEBUG`: Enable debug mode (default: `True`)
- `MAX_HISTORY_LENGTH`: Maximum conversation turns to keep (default: `10`)
- `REQUEST_TIMEOUT`: Timeout for Ollama requests in seconds (default: `60`)

## Usage

1. Make sure Ollama is running:
```bash
ollama serve
```

2. Verify you have at least one model installed:
```bash
ollama list
```

3. Start the Flask application:
```bash
python app.py
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

5. Select your desired model from the dropdown and start chatting!

## Project Structure

```
chatbot-claude/
├── app.py                      # Main Flask application
├── config.py                   # Configuration management
├── requirements.txt            # Python dependencies
├── .env.example               # Example environment variables
├── .gitignore                 # Git ignore patterns
├── README.md                  # This file
├── static/
│   ├── css/
│   │   └── style.css          # UI styling
│   └── js/
│       └── chat.js            # Frontend logic
└── templates/
    └── index.html             # Chat interface
```

## How It Works

### Backend (Flask)

- **GET /**: Serves the main chat interface
- **GET /api/models**: Returns list of available Ollama models
- **POST /api/chat**: Streams chat responses using SSE format

The backend communicates with Ollama's API at `http://localhost:11434/api/generate` and streams the response back to the client in real-time.

### Frontend (JavaScript)

- Uses Fetch API with ReadableStream to handle POST request streaming
- Maintains conversation history in memory
- Dynamically updates the UI as response chunks arrive
- Auto-scrolls to keep the latest message visible

## Troubleshooting

### "Cannot connect to Ollama" error

- Ensure Ollama is running: `ollama serve`
- Check that Ollama is accessible at `http://localhost:11434`
- Verify your firewall isn't blocking the connection

### "Failed to fetch models" error

- Make sure at least one model is installed: `ollama list`
- If no models exist, download one: `ollama pull qwen2.5-coder:7b`

### Response is very slow

- Large models (13B+) require more computing power
- Try using a smaller model (7B or less)
- Check your system resources (CPU/RAM usage)

### Messages not appearing

- Check the browser console for JavaScript errors
- Ensure your browser supports the Fetch API and ReadableStream
- Try refreshing the page

## Development

To run in development mode with auto-reload:

```bash
export FLASK_DEBUG=True  # On Windows: set FLASK_DEBUG=True
python app.py
```

## License

This project is provided as-is for educational and personal use.

## Contributing

Feel free to submit issues or pull requests for improvements!
