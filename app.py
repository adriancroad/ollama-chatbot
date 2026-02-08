import json
import requests
from flask import Flask, render_template, request, Response, jsonify
from flask_cors import CORS
from config import Config

app = Flask(__name__)
CORS(app)

@app.route('/')
def index():
    """Serve the main chat interface"""
    return render_template('index.html')

@app.route('/api/models', methods=['GET'])
def get_models():
    """Fetch available Ollama models"""
    try:
        response = requests.get(
            f'{Config.OLLAMA_BASE_URL}/api/tags',
            timeout=5
        )
        response.raise_for_status()

        models_data = response.json()
        models = [model['name'] for model in models_data.get('models', [])]

        return jsonify({
            'models': models,
            'default': Config.DEFAULT_MODEL
        })

    except requests.exceptions.ConnectionError:
        return jsonify({
            'error': 'Cannot connect to Ollama. Make sure Ollama is running.'
        }), 503

    except Exception as e:
        return jsonify({
            'error': f'Failed to fetch models: {str(e)}'
        }), 500

@app.route('/api/chat', methods=['POST'])
def chat():
    """Stream chat responses from Ollama"""

    # Parse request before generator (must be in request context)
    data = request.get_json()
    model = data.get('model', Config.DEFAULT_MODEL)
    messages = data.get('messages', [])

    if not messages:
        return jsonify({'error': 'No messages provided'}), 400

    # Format messages into a prompt for Ollama
    # Limit conversation history
    messages = messages[-Config.MAX_HISTORY_LENGTH * 2:]

    prompt = ""
    for msg in messages:
        role = msg.get('role', '')
        content = msg.get('content', '')
        if role == 'user':
            prompt += f"User: {content}\n"
        elif role == 'assistant':
            prompt += f"Assistant: {content}\n"

    prompt += "Assistant: "

    def generate():
        try:

            # Make request to Ollama
            ollama_response = requests.post(
                f'{Config.OLLAMA_BASE_URL}/api/generate',
                json={
                    'model': model,
                    'prompt': prompt,
                    'stream': True
                },
                stream=True,
                timeout=Config.REQUEST_TIMEOUT
            )

            ollama_response.raise_for_status()

            # Stream response chunks
            for line in ollama_response.iter_lines():
                if line:
                    try:
                        chunk = json.loads(line)
                        response_text = chunk.get('response', '')
                        done = chunk.get('done', False)

                        # Send chunk to client in SSE format
                        yield f"data: {json.dumps({'response': response_text, 'done': done})}\n\n"

                        if done:
                            break

                    except json.JSONDecodeError:
                        continue

        except requests.exceptions.ConnectionError:
            yield f"data: {json.dumps({'error': 'Cannot connect to Ollama. Make sure Ollama is running.'})}\n\n"

        except requests.exceptions.Timeout:
            yield f"data: {json.dumps({'error': 'Request timed out. Try a shorter message.'})}\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'error': f'Error: {str(e)}'})}\n\n"

    return Response(generate(), mimetype='text/event-stream')

if __name__ == '__main__':
    print(f"Starting Flask server on http://localhost:{Config.FLASK_PORT}")
    print(f"Ollama URL: {Config.OLLAMA_BASE_URL}")
    print(f"Default model: {Config.DEFAULT_MODEL}")
    app.run(
        host='0.0.0.0',
        port=Config.FLASK_PORT,
        debug=Config.FLASK_DEBUG
    )
