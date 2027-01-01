
const WORKER_URL =
    "https://ai-interactive-learning-agent.thiyagaraj2008.workers.dev";

const avatarPanel = document.getElementById("avatar-panel");
const chatPanel = document.getElementById("chat-panel");
const modeButtons = document.querySelectorAll("[data-mode]");
const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const chatMessages = document.getElementById("chat-messages");

let currentMode = "both";
let avatarAudioEnabled = true;
let isWaitingForAI = false;

// Keep the conversation shared across all modes.
const conversationHistory = [
    {
        role: "assistant",
        content: "Hello! How can I help you learn today?"
    }
];

// Audio integration will be connected when the avatar service is added.
function stopAvatarAudio() {
    avatarAudioEnabled = false;

    // Actual avatar stream stopping will be implemented
    // when the LiveAvatar integration is connected.
}

function setAvatarAudioEnabled(enabled) {
    avatarAudioEnabled = enabled;
}

function addMessage(text, sender) {
    const message = document.createElement("div");

    message.className =
        sender === "user" ? "user-message" : "assistant-message";

    message.textContent = text;

    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return message;
}

// Switch between the four operating modes.
function switchMode(mode) {
    currentMode = mode;

    if (mode === "chat") {
        stopAvatarAudio();
    } else {
        setAvatarAudioEnabled(true);
    }

    avatarPanel.hidden = mode === "chat";
    chatPanel.hidden = mode === "avatar";

    modeButtons.forEach(button => {
        const isActive = button.dataset.mode === mode;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
}

// Connect to the Cloudflare Worker and OpenRouter.
async function sendMessage(message) {
    if (isWaitingForAI) return;

    isWaitingForAI = true;

    const loadingMessage = addMessage(
        "Thinking... Please wait.",
        "assistant"
    );

    if (messageInput) {
        messageInput.disabled = true;
    }

    try {
        conversationHistory.push({
            role: "user",
            content: message
        });

        const response = await fetch(`${WORKER_URL}/api/chat`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messages: conversationHistory.slice(-12)
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.reply) {
            throw new Error(
                data.error || "The AI could not generate a response."
            );
        }

        loadingMessage.remove();

        addMessage(data.reply, "assistant");

        conversationHistory.push({
            role: "assistant",
            content: data.reply
        });

    } catch (error) {
        loadingMessage.remove();

        console.error("AI connection error:", error);

        addMessage(
            "Sorry, I couldn't connect to the AI service. Please try again. " +
            error.message,
            "assistant"
        );

    } finally {
        isWaitingForAI = false;

        if (messageInput) {
            messageInput.disabled = false;
            messageInput.focus();
        }
    }
}

// Handle chatbot messages.
if (chatForm) {
    chatForm.addEventListener("submit", async event => {
        event.preventDefault();

        const message = messageInput.value.trim();

        if (!message || isWaitingForAI) return;

        addMessage(message, "user");

        messageInput.value = "";

        await sendMessage(message);
    });
}

// Handle mode selection.
modeButtons.forEach(button => {
    button.addEventListener("click", () => {
        switchMode(button.dataset.mode);
    });
});

// Start in Avatar + Chatbot mode.
switchMode("both");
