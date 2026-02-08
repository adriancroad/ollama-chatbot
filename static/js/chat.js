// State management
let conversationHistory = [];
let currentModel = '';
let isStreaming = false;

// DOM elements
const chatContainer = document.getElementById('chat-container');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const modelSelect = document.getElementById('model-select');
const errorBanner = document.getElementById('error-banner');

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadModels();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    sendButton.addEventListener('click', sendMessage);

    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Auto-resize textarea
    messageInput.addEventListener('input', () => {
        messageInput.style.height = 'auto';
        messageInput.style.height = messageInput.scrollHeight + 'px';
    });
}

// Load available models from API
async function loadModels() {
    try {
        const response = await fetch('/api/models');
        const data = await response.json();

        if (data.error) {
            showError(data.error);
            return;
        }

        const models = data.models || [];
        const defaultModel = data.default || models[0];

        // Clear and populate model selector
        modelSelect.innerHTML = '';
        models.forEach(model => {
            const option = document.createElement('option');
            option.value = model;
            option.textContent = model;
            if (model === defaultModel) {
                option.selected = true;
            }
            modelSelect.appendChild(option);
        });

        currentModel = defaultModel;

    } catch (error) {
        showError('Failed to load models. Please check your connection.');
    }
}

// Send message
async function sendMessage() {
    const message = messageInput.value.trim();

    if (!message || isStreaming) {
        return;
    }

    // Get selected model
    currentModel = modelSelect.value;

    // Add user message to history and UI
    conversationHistory.push({ role: 'user', content: message });
    addMessage('user', message);

    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';

    // Disable input while streaming
    setInputState(false);

    // Stream response
    await streamResponse();

    // Re-enable input
    setInputState(true);
    messageInput.focus();
}

// Stream response from API
async function streamResponse() {
    isStreaming = true;

    // Create assistant message placeholder
    const assistantMessageElement = addMessage('assistant', '');
    const contentElement = assistantMessageElement.querySelector('.message-content');

    let accumulatedResponse = '';

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: currentModel,
                messages: conversationHistory
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();

            if (done) {
                break;
            }

            // Decode chunk
            const chunk = decoder.decode(value, { stream: true });

            // Parse SSE format (data: {...}\n\n)
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    try {
                        const jsonData = JSON.parse(line.substring(6));

                        if (jsonData.error) {
                            showError(jsonData.error);
                            contentElement.textContent = `Error: ${jsonData.error}`;
                            return;
                        }

                        if (jsonData.response) {
                            accumulatedResponse += jsonData.response;
                            contentElement.textContent = accumulatedResponse;

                            // Auto-scroll to bottom
                            chatContainer.scrollTop = chatContainer.scrollHeight;
                        }

                        if (jsonData.done) {
                            // Add complete response to history
                            conversationHistory.push({
                                role: 'assistant',
                                content: accumulatedResponse
                            });
                            return;
                        }

                    } catch (e) {
                        console.error('Error parsing JSON:', e);
                    }
                }
            }
        }

    } catch (error) {
        showError(`Error streaming response: ${error.message}`);
        contentElement.textContent = 'Failed to get response. Please try again.';
    } finally {
        isStreaming = false;
    }
}

// Add message to UI
function addMessage(role, content) {
    // Remove welcome message if exists
    const welcomeMessage = chatContainer.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${role}`;

    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'message-avatar';
    avatarDiv.textContent = role === 'user' ? 'You' : 'AI';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = content;

    messageDiv.appendChild(avatarDiv);
    messageDiv.appendChild(contentDiv);

    chatContainer.appendChild(messageDiv);

    // Auto-scroll to bottom
    chatContainer.scrollTop = chatContainer.scrollHeight;

    return messageDiv;
}

// Set input state (enabled/disabled)
function setInputState(enabled) {
    messageInput.disabled = !enabled;
    sendButton.disabled = !enabled;
    modelSelect.disabled = !enabled;

    if (enabled) {
        sendButton.classList.remove('disabled');
    } else {
        sendButton.classList.add('disabled');
    }
}

// Show error banner
function showError(message) {
    errorBanner.textContent = message;
    errorBanner.classList.remove('hidden');

    setTimeout(() => {
        errorBanner.classList.add('hidden');
    }, 5000);
}
