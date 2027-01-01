
const avatarPanel = document.getElementById("avatar-panel");
const chatPanel = document.getElementById("chat-panel");
const modeButtons = document.querySelectorAll("[data-mode]");
const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const chatMessages = document.getElementById("chat-messages");

let currentMode = "both";

// Avatar audio control.
// A real avatar audio stream will be connected later.
let avatarAudioEnabled = true;

function stopAvatarAudio() {
    avatarAudioEnabled = false;

    // The actual LiveAvatar audio stream will be
    // stopped here when avatar integration is added.
}

function setAvatarAudioEnabled(enabled) {
    avatarAudioEnabled = enabled;
}

function switchMode(mode) {
    currentMode = mode;

    // Stop avatar audio immediately in Chatbot Only mode.
    if (mode === "chat") {
        stopAvatarAudio();
    } else {
        setAvatarAudioEnabled(true);
    }

    // Control panel visibility.
    avatarPanel.hidden = mode === "chat";
    chatPanel.hidden = mode === "avatar";

    // Update selected mode button.
    modeButtons.forEach(button => {
        const selected = button.dataset.mode === mode;

        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

// Connect the four mode buttons.
modeButtons.forEach(button => {
    button.addEventListener("click", () => {
        switchMode(button.dataset.mode);
    });
});

// Handle learner messages.
chatForm.addEventListener("submit", event => {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) return;

    addMessage(message, "user-message");

    messageInput.value = "";

    // AI connection will be implemented in a later step.
    console.log("Learner message:", message);
});

function addMessage(message, className) {
    const messageElement = document.createElement("p");

    messageElement.className = className;
    messageElement.textContent = message;

    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Start in Avatar + Chatbot mode.
switchMode("both");
