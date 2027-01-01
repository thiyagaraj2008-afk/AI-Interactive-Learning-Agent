
/* ==========================================
   AI INTERACTIVE LEARNING AGENT
   Frontend JavaScript – Version 2.0
   ========================================== */

const WORKER_URL =
    "https://ai-interactive-learning-agent.thiyagaraj2008.workers.dev";

/* ==========================================
   DOM ELEMENTS
   ========================================== */

const avatarPanel = document.getElementById("avatar-panel");
const chatPanel = document.getElementById("chat-panel");
const modeButtons = document.querySelectorAll("[data-mode]");

const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const chatMessages = document.getElementById("chat-messages");
const clearChatButton = document.getElementById("clear-chat");

/* ==========================================
   APPLICATION STATE
   ========================================== */

let currentMode = "both";
let avatarAudioEnabled = true;
let isWaitingForAI = false;

const welcomeMessage = "Hello! How can I help you learn today?";

let conversationHistory = [
    {
        role: "assistant",
        content: welcomeMessage
    }
];

/* ==========================================
   AVATAR AUDIO CONTROLS
   ========================================== */

function stopAvatarAudio() {
    avatarAudioEnabled = false;

    // Actual avatar audio and stream stopping
    // will be implemented during avatar integration.
}

function setAvatarAudioEnabled(enabled) {
    avatarAudioEnabled = enabled;
}

/* ==========================================
   SAFE MARKDOWN INLINE FORMATTER
   ========================================== */

function renderInlineMarkdown(text, parent) {
    const pattern =
        /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|_[^_]+_)/g;

    const parts = text.split(pattern);

    parts.forEach(part => {
        if (!part) return;

        let element;

        if (part.startsWith("**") && part.endsWith("**")) {
            element = document.createElement("strong");
            element.textContent = part.slice(2, -2);

        } else if (part.startsWith("`") && part.endsWith("`")) {
            element = document.createElement("code");
            element.textContent = part.slice(1, -1);

        } else if (
            (part.startsWith("*") && part.endsWith("*")) ||
            (part.startsWith("_") && part.endsWith("_"))
        ) {
            element = document.createElement("em");
            element.textContent = part.slice(1, -1);

        } else {
            element = document.createTextNode(part);
        }

        parent.appendChild(element);
    });
}

/* ==========================================
   SAFE MARKDOWN BLOCK FORMATTER
   ========================================== */

function renderMarkdown(text, container) {
    const lines = String(text).replace(/\r\n/g, "\n").split("\n");

    let paragraphLines = [];
    let currentList = null;
    let currentListType = null;
    let codeBlock = false;
    let codeLines = [];

    function flushParagraph() {
        if (!paragraphLines.length) return;

        const paragraph = document.createElement("p");

        renderInlineMarkdown(
            paragraphLines.join(" "),
            paragraph
        );

        container.appendChild(paragraph);
        paragraphLines = [];
    }

    function flushList() {
        if (!currentList) return;

        container.appendChild(currentList);
        currentList = null;
        currentListType = null;
    }

    function flushCode() {
        const pre = document.createElement("pre");
        const code = document.createElement("code");

        code.textContent = codeLines.join("\n");
        pre.appendChild(code);
        container.appendChild(pre);

        codeLines = [];
    }

    for (const line of lines) {

        if (line.trim().startsWith("```")) {
            flushParagraph();
            flushList();

            if (codeBlock) {
                flushCode();
                codeBlock = false;
            } else {
                codeBlock = true;
                codeLines = [];
            }

            continue;
        }

        if (codeBlock) {
            codeLines.push(line);
            continue;
        }

        if (!line.trim()) {
            flushParagraph();
            flushList();
            continue;
        }

        const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);

        if (headingMatch) {
            flushParagraph();
            flushList();

            const heading = document.createElement(
                "h" + headingMatch[1].length
            );

            renderInlineMarkdown(headingMatch[2], heading);
            container.appendChild(heading);
            continue;
        }

        const unorderedMatch = line.match(/^\s*[-*+]\s+(.+)$/);
        const orderedMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);

        if (unorderedMatch || orderedMatch) {
            flushParagraph();

            const listType = unorderedMatch ? "ul" : "ol";

            if (currentListType !== listType) {
                flushList();

                currentList = document.createElement(listType);
                currentListType = listType;
            }

            const item = document.createElement("li");

            renderInlineMarkdown(
                unorderedMatch ? unorderedMatch[1] : orderedMatch[1],
                item
            );

            currentList.appendChild(item);
            continue;
        }

        flushList();
        paragraphLines.push(line);
    }

    flushParagraph();
    flushList();

    if (codeBlock) {
        flushCode();
    }
}

/* ==========================================
   DISPLAY CHAT MESSAGES
   ========================================== */

function addMessage(text, sender) {
    const message = document.createElement("div");

    message.className =
        sender === "user"
            ? "user-message"
            : "assistant-message";

    if (sender === "user") {
        message.textContent = text;
    } else {
        renderMarkdown(text, message);
    }

    chatMessages.appendChild(message);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return message;
}

/* ==========================================
   TYPING INDICATOR
   ========================================== */

function showTypingIndicator() {
    const indicator = document.createElement("div");

    indicator.className =
        "assistant-message typing-indicator";
    indicator.setAttribute("aria-label", "AI is responding");
    indicator.setAttribute("role", "status");

    for (let i = 0; i < 3; i++) {
        const dot = document.createElement("span");
        dot.setAttribute("aria-hidden", "true");
        indicator.appendChild(dot);
    }

    chatMessages.appendChild(indicator);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return indicator;
}

/* ==========================================
   CLEAR CONVERSATION
   ========================================== */

function clearConversation() {
    if (isWaitingForAI) return;

    const confirmed = window.confirm(
        "Are you sure you want to clear this conversation?"
    );

    if (!confirmed) return;

    conversationHistory = [
        {
            role: "assistant",
            content: welcomeMessage
        }
    ];

    chatMessages.replaceChildren();

    addMessage(welcomeMessage, "assistant");

    if (messageInput) {
        messageInput.value = "";
        messageInput.focus();
    }
}

/* ==========================================
   SWITCH OPERATING MODES
   ========================================== */

function switchMode(mode) {
    const validModes = ["both", "chat", "avatar", "voice"];

    if (!validModes.includes(mode)) return;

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

        button.setAttribute(
            "aria-pressed",
            String(isActive)
        );
    });
}

/* ==========================================
   SEND MESSAGE TO OPENROUTER WORKER
   ========================================== */

async function sendMessage(message) {
    if (isWaitingForAI) return;

    isWaitingForAI = true;

    const typingIndicator = showTypingIndicator();

    if (messageInput) {
        messageInput.disabled = true;
    }

    if (clearChatButton) {
        clearChatButton.disabled = true;
    }

    try {
        conversationHistory.push({
            role: "user",
            content: message
        });

        const response = await fetch(
            `${WORKER_URL}/api/chat`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    messages: conversationHistory.slice(-12)
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || `Server error (${response.status}).`
            );
        }

        if (!data.success || !data.reply) {
            throw new Error(
                data.error || "The AI returned an empty response."
            );
        }

        typingIndicator.remove();

        addMessage(data.reply, "assistant");

        conversationHistory.push({
            role: "assistant",
            content: data.reply
        });

    } catch (error) {

        typingIndicator.remove();

        console.error("AI connection error:", error);

        let friendlyMessage =
            "Sorry, I couldn't connect to the AI service.";

        if (error instanceof TypeError) {
            friendlyMessage =
                "Network connection problem. Please check your internet connection and try again.";
        } else if (error.message) {
            friendlyMessage += " " + error.message;
        }

        addMessage(friendlyMessage, "assistant");

    } finally {

        isWaitingForAI = false;

        if (messageInput) {
            messageInput.disabled = false;
            messageInput.focus();
        }

        if (clearChatButton) {
            clearChatButton.disabled = false;
        }
    }
}

/* ==========================================
   CHAT FORM SUBMISSION
   ========================================== */

if (chatForm) {
    chatForm.addEventListener("submit", async event => {
        event.preventDefault();

        const message = messageInput.value.trim();

        if (!message || isWaitingForAI) return;

        if (message.length > 4000) {
            addMessage(
                "Please keep your question within 4,000 characters.",
                "assistant"
            );
            return;
        }

        addMessage(message, "user");

        messageInput.value = "";

        await sendMessage(message);
    });
}

/* ==========================================
   CLEAR BUTTON EVENT
   ========================================== */

if (clearChatButton) {
    clearChatButton.addEventListener(
        "click",
        clearConversation
    );
}

/* ==========================================
   MODE BUTTON EVENTS
   ========================================== */

modeButtons.forEach(button => {
    button.addEventListener("click", () => {
        switchMode(button.dataset.mode);
    });
});

/* ==========================================
   INITIALIZE APPLICATION
   ========================================== */

switchMode("both");

console.log(
    "AI Interactive Learning Agent initialized successfully."
);
