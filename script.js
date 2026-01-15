/**
 * RecrutAI Chat Logic
 * Integrated with n8n Webhook
 */

// --- CONFIGURATION ---
const WEBHOOK_URL = "https://angelpayet.app.n8n.cloud/webhook/chat";
const WELCOME_DELAY = 1000;
const TYPING_DELAY_MIN = 800;
const TYPING_DELAY_MAX = 1500;

// --- DOM ELEMENTS ---
const msgsContainer = document.getElementById("msgs");
const inputArea = document.getElementById("input");
const btnSend = document.getElementById("send");
const infoBanner = document.getElementById("info-banner");
const tokenStatusText = document.getElementById("token-status-text");
const tokenBadge = document.getElementById("token-badge");

// --- STATE ---
const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get("token");

// --- INITIALIZATION ---
function init() {
    validateToken();
    setupEventListeners();

    // Initial greeting split into two messages
    setTimeout(() => {
        addMessage("ai", "Bonjour ! Je suis l'assistant RecrutAI de Lewis Agency.");

        setTimeout(() => {
            const typing = showTypingIndicator();
            setTimeout(() => {
                typing.remove();
                addMessage("ai", "Pour commencer cet entretien, pouvez-vous résumer votre situation actuelle (votre poste, votre secteur d'activité et vos disponibilités) ?");
            }, 1000);
        }, 800);
    }, WELCOME_DELAY);
}

function validateToken() {
    if (!token) {
        showError("Lien expiré ou invalide. Veuillez utiliser le lien reçu par email.");
        tokenStatusText.textContent = "Token manquant";
        tokenBadge.classList.add("invalid");
        disableInput();
    } else {
        tokenStatusText.textContent = "Session active";
        tokenBadge.classList.add("valid");
        btnSend.disabled = false;
    }

    if (!WEBHOOK_URL || WEBHOOK_URL.includes("REMPLACE_MOI")) {
        showError("Configuration système incomplète (Webhook manquant).");
        disableInput();
    }
}

function setupEventListeners() {
    btnSend.addEventListener("click", handleSend);

    inputArea.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });

    // Auto-resize textarea
    inputArea.addEventListener("input", function () {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });
}

// --- CORE ACTIONS ---
async function handleSend() {
    const text = inputArea.value.trim();
    if (!text || btnSend.disabled) return;

    // UI Reset
    inputArea.value = "";
    inputArea.style.height = 'auto';

    addMessage("me", text);
    disableInput();

    const typingIndicator = showTypingIndicator();

    try {
        const response = await fetch(WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, message: text })
        });

        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

        const textResponse = await response.text();
        const data = JSON.parse(textResponse);

        // Hide typing after a small artificial delay for better UX
        setTimeout(() => {
            typingIndicator.remove();
            addMessage("ai", data.reply || "Désolé, je n'ai pas pu traiter votre demande.");

            if (data.done === true) {
                addMessage("ai", "Cet entretien est maintenant terminé. Nous reviendrons vers vous très prochainement. Merci !");
                disableInput();
                tokenStatusText.textContent = "Terminé";
                tokenBadge.classList.replace("valid", "invalid");
            } else {
                enableInput();
            }
        }, getRandomDelay());

    } catch (error) {
        console.error("Fetch error:", error);
        typingIndicator.remove();
        showError("Problème de connexion. Veuillez réessayer dans quelques instants.");
        enableInput();
    }
}

// --- UI HELPERS ---
function addMessage(role, text) {
    const div = document.createElement("div");
    div.className = `message msg-${role}`;
    div.textContent = text;
    msgsContainer.appendChild(div);
    scrollToBottom();
}

function showTypingIndicator() {
    const div = document.createElement("div");
    div.className = "typing";
    div.innerHTML = "<span></span><span></span><span></span>";
    msgsContainer.appendChild(div);
    scrollToBottom();
    return div;
}

function scrollToBottom() {
    msgsContainer.scrollTop = msgsContainer.scrollHeight;
}

function showError(msg) {
    infoBanner.textContent = msg;
    infoBanner.style.display = "block";
}

function disableInput() {
    btnSend.disabled = true;
    inputArea.disabled = true;
    inputArea.placeholder = "Entretien clôturé";
}

function enableInput() {
    btnSend.disabled = false;
    inputArea.disabled = false;
    inputArea.placeholder = "Répondez ici...";
    inputArea.focus();
}

function getRandomDelay() {
    return Math.floor(Math.random() * (TYPING_DELAY_MAX - TYPING_DELAY_MIN + 1)) + TYPING_DELAY_MIN;
}

// Launch
init();
